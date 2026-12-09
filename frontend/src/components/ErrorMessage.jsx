export default function ErrorMessage({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="error-box" role="alert">
      <span>{message}</span>
      <button className="link-button" onClick={onDismiss}>Dismiss</button>
    </div>
  );
}
