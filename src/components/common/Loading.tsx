export function Loading() {
  return (
    <div role="status" aria-busy="true">
      <div className="meter" style={{ width: "12rem" }}><i style={{ width: "60%" }} /></div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
