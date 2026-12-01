// synchronous third-party script, plain image element
export default function Page() {
  return (
    <main>
      <script src="https://example.com/widget.js" />
      <img src="/logo.png" alt="Logo" />
    </main>
  );
}
