import {
  clearScreenDown,
  cursorTo,
  emitKeypressEvents,
  moveCursor,
  type Key,
} from "node:readline";
import type { ReadStream, WriteStream } from "node:tty";

export class TerminalInputError extends Error {}
export class TerminalCancelled extends TerminalInputError {
  constructor(readonly exitCode = 130) {
    super("Management setup cancelled.");
  }
}
type Press = { text: string; key: Key };
type Question = {
  label: string;
  masked: boolean;
  characters: string[];
  cursor: number;
  resolve: (value: string) => void;
  reject: (error: Error) => void;
};

// One reader owns stdin throughout the questions. Typeahead is queued rather than
// discarded between awaited prompts. Secret characters never reach the output stream.
export class ManagementTerminal {
  private question?: Question;
  private queue: Press[] = [];
  private cursorRow = 0;
  private afterCR = false;
  private closed = false;
  private failure?: Error;
  private readonly wasRaw: boolean;
  private readonly wasFlowing: boolean | null;
  constructor(
    private input: ReadStream = process.stdin,
    private output: WriteStream = process.stdout,
  ) {
    this.wasRaw = Boolean(input.isRaw);
    this.wasFlowing = input.readableFlowing;
    try {
      input.setRawMode(true);
      emitKeypressEvents(input);
      input.on("keypress", this.onKey);
      input.on("error", this.onError);
      input.on("end", this.onEnd);
      process.on("SIGINT", this.onInterrupt);
      process.on("SIGTERM", this.onTerminate);
      process.on("SIGHUP", this.onHangup);
      input.resume();
    } catch {
      this.close();
      throw new TerminalInputError("Unable to initialize terminal input.");
    }
  }
  read(label: string, masked = false): Promise<string> {
    this.check();
    if (this.closed || this.question)
      throw new TerminalInputError("Terminal prompt is unavailable.");
    return new Promise((resolve, reject) => {
      this.question = {
        label,
        masked,
        characters: [],
        cursor: 0,
        resolve,
        reject,
      };
      this.render();
      while (this.question && this.queue.length) this.edit(this.queue.shift()!);
    });
  }
  check() {
    if (this.failure) throw this.failure;
  }
  message(value: string) {
    this.output.write(value + "\r\n");
  }
  private onInterrupt = () => this.close(new TerminalCancelled());
  private onTerminate = () => this.close(new TerminalCancelled(143));
  private onHangup = () => this.close(new TerminalCancelled(129));
  private onError = () =>
    this.close(
      new TerminalInputError(
        "Terminal input failed. No credentials were logged.",
      ),
    );
  private onEnd = () =>
    this.close(
      new TerminalInputError("Terminal input closed before completion."),
    );
  private onKey = (text: string | undefined, key: Key = {}) => {
    if (this.closed) return;
    if (key.ctrl && key.name === "c") {
      this.onInterrupt();
      return;
    }
    if (key.ctrl && key.name === "d") {
      this.onEnd();
      return;
    }
    if (key.name === "paste-start" || key.name === "paste-end") return;
    const sequence = key.sequence || text || "";
    // macOS Enter is CR; pasted Windows-style CRLF must not answer twice.
    if (this.afterCR && sequence === "\n") {
      this.afterCR = false;
      return;
    }
    this.afterCR = sequence === "\r";
    const press = { text: text || "", key };
    if (this.question) this.edit(press);
    else this.queue.push(press);
  };
  private edit({ text, key }: Press) {
    const current = this.question;
    if (!current) return;
    if (key.name === "return" || key.name === "enter") {
      current.cursor = current.characters.length;
      this.render();
      this.output.write("\r\n");
      this.cursorRow = 0;
      this.question = undefined;
      const value = current.characters.join("");
      current.characters.length = 0;
      current.resolve(value);
      return;
    }
    if (key.name === "backspace") {
      if (current.cursor) current.characters.splice(--current.cursor, 1);
    } else if (key.name === "delete")
      current.characters.splice(current.cursor, 1);
    else if (key.name === "left")
      current.cursor = Math.max(0, current.cursor - 1);
    else if (key.name === "right")
      current.cursor = Math.min(current.characters.length, current.cursor + 1);
    else if (key.name === "home" || (key.ctrl && key.name === "a"))
      current.cursor = 0;
    else if (key.name === "end" || (key.ctrl && key.name === "e"))
      current.cursor = current.characters.length;
    else if (key.ctrl && key.name === "u") {
      current.characters.length = 0;
      current.cursor = 0;
    } else if (
      text &&
      !key.ctrl &&
      !key.meta &&
      !/[\u0000-\u001f\u007f-\u009f]/u.test(text)
    ) {
      const characters = Array.from(text);
      current.characters.splice(current.cursor, 0, ...characters);
      current.cursor += characters.length;
    } else return;
    this.render();
  }
  private render() {
    const current = this.question;
    if (!current) return;
    // Reserve one terminal column and wrap explicitly: this avoids delayed-wrap
    // cursor errors when editing a long masked password on macOS terminals.
    const width = Math.max(1, (this.output.columns || 80) - 1);
    const label = Array.from(current.label);
    const display = current.masked
      ? Array(current.characters.length).fill("*")
      : current.characters;
    const characters = [...label, ...display];
    const lines: string[] = [];
    for (let offset = 0; offset <= characters.length; offset += width)
      lines.push(characters.slice(offset, offset + width).join(""));
    cursorTo(this.output, 0);
    if (this.cursorRow) moveCursor(this.output, 0, -this.cursorRow);
    clearScreenDown(this.output);
    this.output.write(lines.join("\r\n"));
    const position = label.length + current.cursor;
    const row = Math.floor(position / width);
    if (lines.length - 1 !== row)
      moveCursor(this.output, 0, row - (lines.length - 1));
    cursorTo(this.output, position % width);
    this.cursorRow = row;
  }
  close(error?: Error) {
    if (this.closed) return;
    this.closed = true;
    this.failure = error;
    const current = this.question;
    if (current) {
      try {
        current.cursor = current.characters.length;
        this.render();
        this.output.write("\r\n");
      } catch {
        /* Terminal may have disconnected. */
      }
      current.characters.length = 0;
      this.question = undefined;
      current.reject(
        error || new TerminalInputError("Terminal prompt closed."),
      );
    }
    this.queue.length = 0;
    this.input.removeListener("keypress", this.onKey);
    this.input.removeListener("error", this.onError);
    this.input.removeListener("end", this.onEnd);
    process.removeListener("SIGINT", this.onInterrupt);
    process.removeListener("SIGTERM", this.onTerminate);
    process.removeListener("SIGHUP", this.onHangup);
    try {
      this.input.setRawMode(this.wasRaw);
    } catch {
      /* Restore when the terminal still exists. */
    }
    if (this.wasFlowing === true) this.input.resume();
    else this.input.pause();
  }
}
