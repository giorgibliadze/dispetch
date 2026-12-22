"""Real macOS/POSIX PTY tests; no application/database mutations or credential logs."""
import fcntl
import os
import pathlib
import pty
import re
import secrets
import select
import signal
import struct
import subprocess
import termios
import time

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Terminal:
    def __init__(self, command, env):
        self.master, self.slave = pty.openpty()
        fcntl.ioctl(self.slave, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
        self.before = termios.tcgetattr(self.slave)
        self.output = b""
        self.offset = 0
        self.private = []
        settings = {k: v for k, v in os.environ.items() if "_BOOTSTRAP_" not in k}
        settings.update(env)
        def session():
            os.setsid()
            fcntl.ioctl(0, termios.TIOCSCTTY, 0)
        self.fixture = "tests/fixtures/management-prompts.ts" in command
        # Keep the controlling terminal's session leader alive after Node exits:
        # macOS otherwise revokes the slave and tcgetattr returns ENOTTY.
        supervisor = ["/bin/sh", "-c", '"$@"; prompt_status=$?; printf "\\nPTY_CHILD_DONE:%s\\n" "$prompt_status"; IFS= read -r prompt_ack; exit "$prompt_status"', "prompt-pty"]
        self.process = subprocess.Popen(supervisor + command, cwd=ROOT, env=settings, stdin=self.slave,
                                        stdout=self.slave, stderr=self.slave, preexec_fn=session)

    def read(self, timeout=0.1):
        if select.select([self.master], [], [], timeout)[0]:
            self.output += os.read(self.master, 65536)

    def expect(self, text, timeout=10):
        end = time.monotonic() + timeout
        target = text.encode()
        while time.monotonic() < end:
            found = self.output.find(target, self.offset)
            if found >= 0:
                self.offset = found + len(target)
                return
            self.read()
        raise AssertionError("Expected terminal prompt/state did not appear (output redacted): " + text)

    def send(self, text, private=False):
        value = text.encode() if isinstance(text, str) else text
        if private:
            self.private.append(value.replace(b"\r", b"").replace(b"\n", b""))
        os.write(self.master, value)

    def finish(self, code):
        if self.fixture:
            self.expect("PROMPT_RESTORED_READY")
            assert termios.tcgetattr(self.slave) == self.before, "Input settings were not restored before Node exited"
            self.signal_node(signal.SIGUSR2)
        self.expect("PTY_CHILD_DONE:")
        end = time.monotonic() + 3
        while not re.search(rb"PTY_CHILD_DONE:(\d+)", self.output) and time.monotonic() < end:
            self.read()
        match = re.search(rb"PTY_CHILD_DONE:(\d+)", self.output)
        assert match and int(match.group(1)) in (code if isinstance(code, tuple) else (code,)), "Unexpected child exit status (output redacted)"
        assert termios.tcgetattr(self.slave) == self.before, "Terminal settings were not restored"
        # The supervisor exists only to keep macOS from revoking the PTY. The
        # actual CLI has exited with the checked status; stop this waiting shell.
        self.process.kill()
        self.process.wait(timeout=3)
        for _ in range(3):
            self.read(0.01)
        assert all(not value or (value not in self.output and value not in self.clean()) for value in self.private), "Private input was echoed (redacted)"

    def signal_node(self, value):
        match = re.search(rb"PROMPT_TEST_PID:(\d+)", self.output)
        assert match, "Prompt process ID unavailable"
        os.kill(int(match.group(1)), value)

    def clean(self):
        return re.sub(rb"\x1b\[[0-?]*[ -/]*[@-~]", b"", self.output).replace(b"\r", b"").replace(b"\n", b"")

    def close(self):
        if self.process.poll() is None:
            self.process.kill()
            self.process.wait(timeout=3)
        os.close(self.master)
        os.close(self.slave)


def scenario(mode="bootstrap", extra=None, owner=None, dispatcher=None):
    owner = owner or "Owner-" + secrets.token_hex(10)
    dispatcher = dispatcher or "Dispatch-" + secrets.token_hex(10)
    env = {"OWNER_BOOTSTRAP_EMAIL": "owner@example.test", "OWNER_BOOTSTRAP_PHONE": "+995555110901",
           "DISPATCHER_BOOTSTRAP_EMAIL": "dispatcher@example.test", "DISPATCHER_BOOTSTRAP_PHONE": "+995555110902",
           "OWNER_BOOTSTRAP_PASSWORD": "", "DISPATCHER_BOOTSTRAP_PASSWORD": "",
           "PROMPT_TEST_EXPECT_OWNER": owner, "PROMPT_TEST_EXPECT_DISPATCHER": dispatcher}
    env.update(extra or {})
    terminal = Terminal(["node", "--env-file=.env", "--import", "tsx", "tests/fixtures/management-prompts.ts", mode], env)
    return terminal, owner, dispatcher


def test_masked_capture():
    terminal, owner, dispatcher = scenario()
    try:
        terminal.expect("OWNER password")
        terminal.private.append(owner.encode())
        for character in owner + "xy":
            terminal.send(character)
            terminal.read(0.002)
        terminal.send(b"\x7f\x7f")
        terminal.expect("*" * len(owner))
        terminal.send("\r")
        terminal.expect("OWNER confirm password")
        terminal.send(owner + "\r", private=True)
        terminal.expect("DISPATCHER password")
        terminal.send("\x1b[200~" + dispatcher + "\x1b[201~\r", private=True)
        terminal.expect("DISPATCHER confirm password")
        terminal.private.append(dispatcher.encode())
        terminal.send(dispatcher + "x\x08\r")
        terminal.expect("PROMPT_CAPTURE_OK")
        terminal.finish(0)
    finally:
        terminal.close()


def test_mismatch_and_fast_paste():
    extra = {"OWNER_BOOTSTRAP_EMAIL": "", "OWNER_BOOTSTRAP_PHONE": "",
             "DISPATCHER_BOOTSTRAP_EMAIL": "", "DISPATCHER_BOOTSTRAP_PHONE": "",
             "PROMPT_TEST_EXPECT_OWNER_EMAIL": "owner@prompt.test", "PROMPT_TEST_EXPECT_OWNER_PHONE": "+995555110901",
             "PROMPT_TEST_EXPECT_DISPATCHER_EMAIL": "dispatcher@prompt.test", "PROMPT_TEST_EXPECT_DISPATCHER_PHONE": "+995555110902"}
    terminal, owner, dispatcher = scenario(extra=extra)
    try:
        terminal.expect("OWNER email:")
        terminal.private.extend([owner.encode(), dispatcher.encode(), (owner + "wrong").encode(), (dispatcher + "wrong").encode()])
        # A complete paste in one write: input after each Enter must survive the
        # asynchronous transition to confirmation, retries and the next account.
        terminal.send("\r\n".join(["owner@prompt.test", "+995555110901", owner, owner + "wrong", owner, owner,
                                      "dispatcher@prompt.test", "+995555110902", dispatcher, dispatcher + "wrong", dispatcher, dispatcher]) + "\r\n")
        terminal.expect("Passwords did not match. Please try again for OWNER.")
        terminal.expect("Passwords did not match. Please try again for DISPATCHER.")
        terminal.expect("PROMPT_CAPTURE_OK")
        terminal.finish(0)
        assert terminal.output.count(b"Passwords did not match.") == 2
    finally:
        terminal.close()


def test_length_limits_and_unicode():
    owner, dispatcher = secrets.token_hex(6), secrets.token_hex(64)
    terminal, _, _ = scenario(owner=owner, dispatcher=dispatcher)
    try:
        terminal.expect("OWNER password")
        short, long = secrets.token_hex(5), secrets.token_hex(64) + "x"
        terminal.private.extend([owner.encode(), dispatcher.encode(), short.encode(), long.encode()])
        terminal.send("\n".join([short, owner, owner, long, dispatcher, dispatcher]) + "\n")
        terminal.expect("PROMPT_CAPTURE_OK")
        terminal.finish(0)
        assert terminal.output.count("Password must contain 12–128 characters".encode()) == 2
        assert b"*" * 128 in terminal.clean(), "Long input was not fully masked"
    finally:
        terminal.close()
    terminal, owner, dispatcher = scenario(dispatcher="Dispatch-" + secrets.token_hex(8) + "é🚚")
    try:
        terminal.expect("OWNER password")
        terminal.private.extend([owner.encode(), dispatcher.encode()])
        terminal.send("\r".join([owner, owner, dispatcher[:-1] + "🚗\x7f🚚", dispatcher]) + "\r")
        terminal.expect("PROMPT_CAPTURE_OK")
        terminal.finish(0)
    finally:
        terminal.close()


def test_verification_capture():
    terminal, owner, dispatcher = scenario("verify")
    try:
        terminal.expect("OWNER password")
        terminal.private.extend([owner.encode(), dispatcher.encode()])
        terminal.send(owner + "\r\n" + dispatcher + "\r\n")
        terminal.expect("PROMPT_CAPTURE_OK")
        terminal.finish(0)
        assert b"confirm password" not in terminal.output
    finally:
        terminal.close()


def test_cleanup():
    for kind in ["keyboard", "signal", "eof", "error"]:
        terminal, owner, _ = scenario(extra={"PROMPT_TEST_INJECT_ERROR": "true"} if kind == "error" else None)
        try:
            terminal.expect("OWNER password")
            terminal.send(owner, private=True)
            terminal.expect("*" * len(owner))
            if kind == "keyboard": terminal.send(b"\x03")
            elif kind == "signal": terminal.signal_node(signal.SIGINT)
            elif kind == "eof": terminal.send(b"\x04")
            elif kind == "error": terminal.signal_node(signal.SIGUSR2)
            terminal.finish(130 if kind in ["keyboard", "signal"] else 1)
        finally:
            terminal.close()


def test_real_commands_cancel_safely():
    for name in ["bootstrap", "verify"]:
        secret = "Terminal-" + secrets.token_hex(10)
        env = {"OWNER_BOOTSTRAP_EMAIL": "prompt-only@example.test", "OWNER_BOOTSTRAP_PHONE": "+995555110901",
               "DISPATCHER_BOOTSTRAP_EMAIL": "prompt-only-dispatch@example.test", "DISPATCHER_BOOTSTRAP_PHONE": "+995555110902",
               "OWNER_BOOTSTRAP_PASSWORD": "", "DISPATCHER_BOOTSTRAP_PASSWORD": ""}
        terminal = Terminal(["./node_modules/.bin/pnpm", "management:" + name], env)
        try:
            terminal.expect("OWNER password")
            terminal.private.append(secret.encode())
            if name == "bootstrap":
                terminal.send(secret + "\r" + secret + "wrong\r" + secret + "\r" + secret + "\r")
                terminal.expect("Passwords did not match. Please try again for OWNER.")
            else:
                terminal.send(secret + "\r")
            terminal.expect("DISPATCHER password")
            terminal.send(b"\x03")
            terminal.expect("Management setup cancelled.")
            terminal.finish((130, 1))
            assert b"PostgreSQL confirmed" not in terminal.output
        finally:
            terminal.close()


if __name__ == "__main__":
    tests = [test_masked_capture, test_mismatch_and_fast_paste, test_length_limits_and_unicode,
             test_verification_capture, test_cleanup, test_real_commands_cancel_safely]
    for test in tests:
        test()
        print("PASS: " + test.__name__)
    print("All interactive PTY checks passed; no database writes were invoked.")
