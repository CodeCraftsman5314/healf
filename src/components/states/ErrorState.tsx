// when the API request fails this offers a retry
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 py-16 text-center"
    >
      <p className="text-lg font-medium text-red-800">Something went wrong</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-red-600">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
      >
        Try again
      </button>
    </div>
  );
}
