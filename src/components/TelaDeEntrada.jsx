// Molde das telas antes do login: formulário à esquerda, foto à direita
export default function TelaDeEntrada({ titulo, children }) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-full md:w-[40%] bg-gray-200 p-6 md:p-[50px] flex flex-col justify-center">
        <div className="bg-white rounded-md shadow p-4 md:w-[90%]">
          <img src="/img/Logo_Usina.png" alt="SimPAA" className="mb-4" />
          <h1>{titulo}</h1>
          {children}
        </div>
      </aside>
      <main className="hidden md:block flex-1 bg-gray-400">
        <img src="/img/imagem_fundo.png" alt="" className="w-full h-full object-cover" />
      </main>
    </div>
  );
}
