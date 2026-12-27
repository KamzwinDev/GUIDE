function redact(text) {
  return String(text).replace(/[MN][A-Za-z\d.-]{20,}\.?[A-Za-z\d_-]*/g, '[TOKEN]');
}

export class Logger {
  static #instance;

  static get shared() {
    if (!Logger.#instance) Logger.#instance = new Logger();
    return Logger.#instance;
  }

  #write(level, scope, message, extra) {
    const stamp = new Date().toISOString();
    const prefix = `[${stamp}] [${level}] [${scope}]`;
    const safeMessage = redact(message);
    if (level === 'ERROR') {
      console.error(prefix, safeMessage, extra ?? '');
    } else if (level === 'WARN') {
      console.warn(prefix, safeMessage, extra ?? '');
    } else {
      console.log(prefix, safeMessage, extra ?? '');
    }
  }

  info(scope, message, extra) {
    this.#write('INFO', scope, message, extra);
  }

  warn(scope, message, extra) {
    this.#write('WARN', scope, message, extra);
  }

  error(scope, message, extra) {
    this.#write('ERROR', scope, message, extra);
  }

  debug(scope, message, extra) {
    if (process.env.GUIDE_DEBUG === '1') this.#write('DEBUG', scope, message, extra);
  }
}

export const logger = Logger.shared;
