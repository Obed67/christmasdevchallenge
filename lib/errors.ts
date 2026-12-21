export function getErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  if (error && typeof error === "object") {
    const record = error as {
      message?: unknown;
      error?: unknown;
      error_description?: unknown;
      msg?: unknown;
      code?: unknown;
    };

    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
    if (typeof record.error_description === "string" && record.error_description.trim()) {
      return record.error_description;
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
    if (typeof record.msg === "string" && record.msg.trim()) {
      return record.msg;
    }
    if (typeof record.code === "string" && record.code.trim()) {
      return record.code;
    }

    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }

  if (error == null) {
    return String(error);
  }

  return String(error);
}
