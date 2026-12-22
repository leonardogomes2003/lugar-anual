import { useState } from 'react'
import { Campo, Segmentos } from '../../components/Campos'
import { useDados } from '../../state/dados'
import { Seccao } from './Definicoes'

export function SeccaoConta() {
  const { conta } = useDados()
  return <Seccao titulo="Conta">{conta?.token ? <ContaLigada username={conta.username} /> : <EntrarOuCriar />}</Seccao>
}

function ContaLigada({ username }: { username: string }) {
  const { estadoSync, sincronizar, sair } = useDados()
  const [aConfirmar, setAConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  const estado = {
    'a-sincronizar': 'A sincronizar…',
    'em-dia': 'Tudo guardado na conta.',
    'sem-rede': 'Sem ligação. O que mudares fica no telemóvel e é enviado mais tarde.',
    erro: estadoSync.fase === 'erro' ? estadoSync.mensagem : '',
  }[estadoSync.fase]

  async function terminar() {
    setOcupado(true)
    setErro('')
    try {
      await sair()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui sair da conta.')
      setOcupado(false)
      setAConfirmar(false)
    }
  }

  return (
    <>
      <div>
        <p className="text-xl font-bold">{username}</p>
        <p role="status" className={`mt-1 text-sm ${estadoSync.fase === 'erro' ? 'text-alerta' : 'text-nevoa'}`}>
          {estado}
        </p>
      </div>
      {erro && <p role="alert" className="text-sm font-semibold text-alerta">{erro}</p>}
      {aConfirmar ? (
        <div className="space-y-3 rounded-xl bg-noite p-4">
          <p className="text-sm">Os dados saem deste telemóvel e ficam na conta. Para os voltares a ver, precisas do username e do código.</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={ocupado} onClick={() => setAConfirmar(false)} className="botao botao-secundario">
              Cancelar
            </button>
            <button type="button" disabled={ocupado} onClick={() => void terminar()} className="botao botao-principal">
              {ocupado ? 'A sair…' : 'Sair'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={estadoSync.fase === 'a-sincronizar'}
            onClick={() => void sincronizar()}
            className="botao botao-secundario"
          >
            Sincronizar
          </button>
          <button type="button" onClick={() => setAConfirmar(true)} className="botao botao-secundario">
            Sair da conta
          </button>
        </div>
      )}
    </>
  )
}

function EntrarOuCriar() {
  const { conta, entrar, criarConta } = useDados()
  const [modo, setModo] = useState<'criar' | 'entrar'>(conta ? 'entrar' : 'criar')
  const [username, setUsername] = useState(conta?.username ?? '')
  const [codigo, setCodigo] = useState('')
  const [repetido, setRepetido] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const criar = modo === 'criar'

  async function enviar() {
    if (!/^[a-z0-9._-]{3,20}$/i.test(username.trim())) {
      return setErro('O username tem de ter 3 a 20 letras ou números, sem espaços nem acentos.')
    }
    if (codigo.length !== 4) return setErro('O código tem de ter 4 dígitos.')
    if (criar && codigo !== repetido) return setErro('Os dois códigos não são iguais.')
    setOcupado(true)
    setErro('')
    try {
      await (criar ? criarConta : entrar)(username, codigo)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo falhou. Tenta outra vez.')
      setOcupado(false)
    }
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onChange={() => setErro('')}
      onSubmit={(e) => {
        e.preventDefault()
        void enviar()
      }}
    >
      <p className="text-sm text-nevoa">
        {conta
          ? 'A sessão terminou. Entra outra vez para continuares a sincronizar.'
          : 'Opcional. Com conta, os teus dados ficam guardados online e podes abri-los noutro telemóvel. Quem gere a app tem acesso técnico a esses dados.'}
      </p>
      {!conta && (
        <Segmentos
          nome="Criar conta ou entrar"
          valor={modo}
          mudar={(m) => {
            setModo(m)
            setErro('')
          }}
          opcoes={[
            { valor: 'criar', nome: 'Criar conta' },
            { valor: 'entrar', nome: 'Entrar' },
          ]}
        />
      )}
      <Campo nome="Username">
        {(id) => (
          <input
            id={id}
            className="campo"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        )}
      </Campo>
      <CampoCodigo nome="Código de 4 dígitos" novo={criar} valor={codigo} mudar={setCodigo} />
      {criar && (
        <>
          <CampoCodigo nome="Repete o código" novo valor={repetido} mudar={setRepetido} />
          <p className="text-sm text-ouro">Guarda bem o código. Sem email, a app não o consegue recuperar.</p>
        </>
      )}
      {erro && <p role="alert" className="text-sm font-semibold text-alerta">{erro}</p>}
      <button type="submit" disabled={ocupado} className="botao botao-principal w-full">
        {ocupado ? 'Um momento…' : criar ? 'Criar conta' : 'Entrar'}
      </button>
      {!conta && <p className="text-sm text-nevoa">O que já tens neste telemóvel é junto à conta.</p>}
    </form>
  )
}

function CampoCodigo(props: { nome: string; novo: boolean; valor: string; mudar: (v: string) => void }) {
  return (
    <Campo nome={props.nome}>
      {(id) => (
        <input
          id={id}
          type="password"
          className="campo numeros text-xl! tracking-[0.4em]"
          inputMode="numeric"
          autoComplete={props.novo ? 'new-password' : 'current-password'}
          maxLength={4}
          value={props.valor}
          onChange={(e) => props.mudar(e.target.value.replace(/\D/g, ''))}
        />
      )}
    </Campo>
  )
}
