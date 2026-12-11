/** Thrown anywhere in an API call to end it with a status code and a message. */
export class HttpError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    /** Machine-readable fields merged into the JSON body. */
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "HttpError";
  }

  static badRequest(message: string) {
    return new HttpError(message, 400);
  }
  static unauthorized(message = "Please sign in.") {
    return new HttpError(message, 401);
  }
  static forbidden(message = "You do not have permission to do that.") {
    return new HttpError(message, 403);
  }
  static notFound(message = "Not found.") {
    return new HttpError(message, 404);
  }
  static unavailable(message: string) {
    return new HttpError(message, 503);
  }
  static conflict(message: string) {
    return new HttpError(message, 409);
  }
  /** 403 as in the PHP app. The browser tells it apart from a permission denial by `code`. */
  static csrf(message = "Your session expired. Refresh the page and try again.") {
    return new HttpError(message, 403, { code: "csrf" });
  }
}
