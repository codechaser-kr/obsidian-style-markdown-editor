type ResolvePdfData = (
  target: string,
) =>
  | ArrayBuffer
  | Blob
  | Promise<ArrayBuffer | Blob | Uint8Array | undefined>
  | Uint8Array
  | undefined;

export type { ResolvePdfData };
