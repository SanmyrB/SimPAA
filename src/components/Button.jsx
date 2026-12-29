// Button.jsx
export default function Button({ className = "", children, ...props }) {
  return (
    <button
      {...props}
      className={`botao ${className}`}
    >
      {children}
    </button>
  );
}
