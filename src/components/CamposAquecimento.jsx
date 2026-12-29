import FormSection from "./FormSection";
import Input from "./Input";
import SelectInput from "./SelectInput";

const FLUIDOS = [
  { value: "vinhaca", label: "Vinhaça" },
  { value: "condensado", label: "Condensado" },
];

const CAMPOS = [
  ["tempRegeneradores", "Temperatura na Saída dos Regeneradores (ºC)"],
  ["numRegeneradores", "Quantidade de Regeneradores"],
  ["tempFluidoQuente", "Temperatura da Vinhaça ou Condensado (ºC)"],
  ["tempTrocador", "Temperatura na Saída dos Trocadores (ºC)"],
];

/** Aquecimento do caldo: os mesmos campos em todas as telas. */
export default function CamposAquecimento({ dados, onMudar }) {
  return (
    <FormSection title="Aquecimento do Caldo">
      <SelectInput
        label="Fluido Quente dos Regeneradores"
        value={dados.fluidoRegeneradores}
        onChange={(e) => onMudar("fluidoRegeneradores", e.target.value)}
        options={FLUIDOS}
      />
      {CAMPOS.map(([campo, label]) => (
        <Input
          key={campo}
          label={label}
          type="number"
          min="0"
          value={dados[campo]}
          onChange={(e) => onMudar(campo, e.target.value)}
        />
      ))}
    </FormSection>
  );
}
