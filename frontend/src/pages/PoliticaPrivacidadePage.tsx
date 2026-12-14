import { message, useLocale } from '../i18n';

const sections = [
  ['dados-tratados', 'politica.privacidade.quais.dados.tratamos', 'politica.privacidade.tratamos.dados.cadastrais.de.contato.endereco.entregas.pagamentos.co'],
  ['uso-dos-dados', 'politica.privacidade.para.que.usamos.os.dados', 'politica.privacidade.usamos.os.dados.para.prestar.e.acompanhar.entregas.manter.contas.ate'],
  ['compartilhamento', 'politica.privacidade.compartilhamento.e.conservacao', 'politica.privacidade.os.dados.sao.acessados.apenas.por.pessoas.e.fornecedores.necessarios'],
  ['cookies', 'politica.privacidade.cookies.e.armazenamento.local', 'politica.privacidade.usamos.um.cookie.essencial.de.sessao.para.renovar.o.acesso.e.armazen'],
  ['direitos', 'politica.privacidade.seus.direitos', 'politica.privacidade.voce.pode.solicitar.confirmacao.acesso.correcao.portabilidade.anonim'],
  ['seguranca', 'politica.privacidade.seguranca', 'politica.privacidade.adotamos.controles.tecnicos.e.organizacionais.para.reduzir.acessos.i'],
] as const;

export function PoliticaPrivacidadePage() {
  useLocale();
  return (
    <article className="siteSection siteContainer privacyPolicy">
      <header>
        <h1>{message('politica.privacidade.politica.de.privacidade')}</h1>
        <p>{message('politica.privacidade.ultima.atualizacao.8.de.outubro.de.2026')}</p>
      </header>
      <nav className="privacyIndex" aria-label={message('politica.privacidade.nesta.pagina')}>
        <p>{message('politica.privacidade.nesta.pagina')}</p>
        <ul>
          {sections.map(([id, title]) => <li key={id}><a href={`#${id}`}>{message(title)}</a></li>)}
          <li><a href="#contato-privacidade">{message('politica.privacidade.contato')}</a></li>
        </ul>
      </nav>
      {sections.map(([id, title, content]) => (
        <section key={id}>
          <h2 id={id} tabIndex={-1}>{message(title)}</h2>
          <p>{message(content)}</p>
        </section>
      ))}
      <section>
        <h2 id="contato-privacidade" tabIndex={-1}>{message('politica.privacidade.contato')}</h2>
        <p>
          {message('politica.privacidade.para.duvidas.ou.solicitacoes.de.privacidade.escreva.para')}{' '}
          <a href="mailto:empresajsboy@gmail.com">empresajsboy@gmail.com</a>
          {message('politica.privacidade.poderemos.solicitar.informacoes.adicionais.para.confirmar.a.identida')}
        </p>
      </section>
    </article>
  );
}
