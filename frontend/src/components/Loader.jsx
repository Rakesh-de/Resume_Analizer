export default function Loader({
  message = "Loading your workspace..."
}) {
  return (
    <div className="dashboard-loader">
      <div className="loader-spinner"></div>

      <p>{message}</p>
    </div>
  );
}