import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { configurado, supabase, veioDoLinkDeSenha } from "../services/supabase";
import { buscarVinculo, souAdministrador } from "../services/turmas";
import { buscarPerfil } from "../services/conta";
import { assinarConfirmacao, estaConfirmando } from "../services/doisFatores";
import { precisaDoCodigo } from "../utils/doisFatores";
import { AuthContext } from "./useAuth";

// O link de "Esqueceu a senha?" abre uma sessão que só serve para criar a
// senha nova. O dono dela fica guardado para a trava valer se a página for
// recarregada.
const CHAVE = "simpaa_senha_nova";
function guardarRecuperacao(id) {
  if (id) localStorage.setItem(CHAVE, id);
  else localStorage.removeItem(CHAVE);
  return id;
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [carregando, setCarregando] = useState(configurado);
  // Perfil, vínculo com a turma e administrador, lidos do banco para cada pessoa
  const [dados, setDados] = useState(null);
  const [recuperacao, setRecuperacao] = useState(() => localStorage.getItem(CHAVE));

  const usuario = sessao?.user ?? null;
  const id = usuario?.id ?? null;
  const confirmando = useSyncExternalStore(assinarConfirmacao, estaConfirmando);
  const precisaCodigo = !confirmando && precisaDoCodigo(sessao);
  const recuperando = id !== null && recuperacao === id;
  const meus = dados?.id === id ? dados : null;

  useEffect(() => {
    if (!configurado) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && veioDoLinkDeSenha)
        setRecuperacao(guardarRecuperacao(data.session.user.id));
      setSessao(data.session);
      setCarregando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, nova) => {
      if (evento === "PASSWORD_RECOVERY" && nova)
        setRecuperacao(guardarRecuperacao(nova.user.id));
      if (evento === "SIGNED_OUT") {
        setRecuperacao(guardarRecuperacao(null));
        setDados(null);
      }
      setSessao(nova);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const ler = useCallback(async () => {
    try {
      const [perfil, vinculo, admin] = await Promise.all([
        buscarPerfil(id),
        buscarVinculo(),
        souAdministrador(),
      ]);
      return { id, perfil, vinculo, admin };
    } catch (erro) {
      console.error(erro);
      return { id, falhou: true };
    }
  }, [id]);

  // Quem ativou as duas etapas espera o código: antes dele o banco recusa
  useEffect(() => {
    if (!id || precisaCodigo || recuperando || meus) return;
    let ativo = true;
    ler().then((novos) => ativo && setDados(novos));
    return () => {
      ativo = false;
    };
  }, [id, precisaCodigo, recuperando, meus, ler]);

  const valor = {
    configurado,
    carregando,
    usuario,
    recuperando,
    precisaCodigo,
    perfil: meus?.perfil ?? null, // { nome, ies, curso, semestre }
    vinculo: meus?.vinculo ?? null, // { papel, pedido, professor, ... }
    professor: meus?.vinculo?.papel === "professor",
    admin: meus?.admin ?? false,
    falhou: meus?.falhou ?? false,
    reler: async () => setDados(await ler()),
    terminarRecuperacao: () => setRecuperacao(guardarRecuperacao(null)),
  };
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
