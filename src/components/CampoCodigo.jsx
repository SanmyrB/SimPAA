import Input from "./Input";

export default function CampoCodigo(props) {
  return (
    <Input
      label="Código do app autenticador"
      name="codigo"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={7}
      placeholder="000000"
      required
      {...props}
    />
  );
}
