import { MapPin, Plus } from 'lucide-react';
import { emitToast } from '../services/toastBus';
import { message, useLocale } from '../i18n';
import { FormEvent, useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/apiError";
import { Modal } from "../components/Modal";
import { EmptyState, ConfirmDialog, FeedbackMessage, LoadingState } from '../components/AsyncState';

export type Endereco = {
  id: string;
  apelido: string;
  endereco: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  complemento: string;
  referencia: string;
  contatoNome: string;
  contatoTelefone: string;
  versao: number;
};
const empty = {
  apelido: "",
  endereco: "",
  bairro: "",
  cidade: "",
  estado: "CE",
  cep: "",
  complemento: "",
  referencia: "",
  contatoNome: "",
  contatoTelefone: "",
};
export function EnderecosPage() {
  useLocale();
  const [items, setItems] = useState<Endereco[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<Endereco | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState('');
  const [pending, setPending] = useState<Endereco | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  async function load() {
    setLoading(true);
    setError('');
    try {
      setItems((await api.get<Endereco[]>("/cliente/enderecos")).data);
    } catch (r) {
      setError(apiErrorMessage(r, message("enderecos.nao.foi.possivel.carregar.enderecos")));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      if (editing)
        await api.put(`/cliente/enderecos/${editing.id}`, form, {
          headers: { "If-Match": String(editing.versao) },
        });
      else await api.post("/cliente/enderecos", form);
      emitToast(message('portal.ui.saved'), 'success');
      setOpen(false);
      await load();
    } catch (r) {
      setActionError(apiErrorMessage(r, message("enderecos.nao.foi.possivel.salvar.o.endereco")));
    } finally {
      setBusy(false);
    }
  }

  async function remover() {
    if (!pending || busy) return;
    setBusy(true);
    setActionError('');
    try {
      await api.delete(`/cliente/enderecos/${pending.id}`, {
        headers: { 'If-Match': String(pending.versao) },
      });
      setPending(null);
      await load();
    } catch (reason) {
      setActionError(apiErrorMessage(reason, message('enderecos.nao.foi.possivel.remover')));
    } finally {
      setBusy(false);
    }
  }
  function addAddress() {
    setForm(empty);
    setEditing(null);
    setActionError('');
    setOpen(true);
  }
  return (
    <main>
      <div className="addr-head">
        <p>{message("enderecos.locais.frequentes.para.novas.solicitacoes.alteracoes.aqui.preservam.")}</p>
        <button className="btn btn-primary" onClick={addAddress}><Plus />{message("enderecos.incluir.endereco")}</button>
      </div>
      <section className="addr-grid stagger">
        {error ? <p role="alert">{error}</p> : null}
        {loading ? <LoadingState /> : !items.length && !error ? <EmptyState title={message("enderecos.nenhum.endereco.salvo")} /> : null}
        {items.map((item) => (
          <article key={item.id} className="card addr">
            <div>
              <span className="tag"><MapPin size={14} aria-hidden/> {item.bairro}</span>
              <h3>{item.apelido}</h3>
              <p>
                {item.endereco} · {item.bairro} · {item.cidade}/{item.estado}
              </p>
              <p>
                {[item.contatoNome,item.contatoTelefone].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="acts">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setForm({
                    apelido: item.apelido ?? '', endereco: item.endereco ?? '', bairro: item.bairro ?? '',
                    cidade: item.cidade ?? '', estado: item.estado ?? empty.estado, cep: item.cep ?? '',
                    complemento: item.complemento ?? '', referencia: item.referencia ?? '',
                    contatoNome: item.contatoNome ?? '', contatoTelefone: item.contatoTelefone ?? '',
                  });
                  setEditing(item);
                  setActionError('');
                  setOpen(true);
                }}
              >
                {message("enderecos.editar")} </button>
              <button
                className="btn btn-danger btn-sm"
                disabled={busy}
                onClick={() => { setActionError(''); setPending(item); }}
              >
                {message("enderecos.remover")} </button>
            </div>
          </article>
        ))}
        <button className="addr-add" onClick={addAddress}><span>＋ {message("enderecos.incluir.endereco")}</span></button>
      </section>
      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        title={editing ? message("enderecos.editar.endereco") : message("enderecos.incluir.endereco")}
      >
        <form className="settingsForm" onSubmit={salvar}>
          {Object.entries({
            apelido: message("enderecos.nome.do.local"),
            endereco: message("enderecos.endereco.completo"),
            bairro: message("enderecos.bairro"),
            cidade: message("enderecos.cidade"),
            estado: message("enderecos.uf"),
            cep: message("enderecos.cep"),
            complemento: message("enderecos.complemento"),
            referencia: message("enderecos.referencia.e.instrucoes.de.acesso"),
            contatoNome: message("enderecos.nome.do.contato"),
            contatoTelefone: message("enderecos.telefone.do.contato"),
          }).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                required={[
                  "apelido",
                  "endereco",
                  "bairro",
                  "cidade",
                  "estado",
                ].includes(key)}
                maxLength={
                  key === "estado"
                    ? 2
                    : key === "cep"
                      ? 8
                      : key === "referencia"
                        ? 500
                        : key === "complemento"
                          ? 120
                          : key === "contatoTelefone"
                            ? 30
                            : key === "apelido" ||
                                key === "bairro" ||
                                key === "cidade"
                              ? 80
                              : key === "contatoNome"
                                ? 140
                                : 180
                }
                value={form[key as keyof typeof empty]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [key]:
                      key === "cep"
                        ? e.target.value.replace(/\D/g, "")
                        : e.target.value,
                  })
                }
              />
            </label>
          ))}
          {actionError && <FeedbackMessage tone="error">{actionError}</FeedbackMessage>}
          <button className="primaryButton" disabled={busy}>
            {busy ? message("comum.salvando") : message("enderecos.salvar")}
          </button>
        </form>
      </Modal>
      <ConfirmDialog open={pending !== null} title={message('enderecos.remover')}
        description={message('enderecos.remover.o.endereco.value', { value1: pending?.apelido })}
        confirmLabel={message('enderecos.remover')} danger busy={busy} error={actionError}
        onCancel={() => setPending(null)} onConfirm={() => void remover()} />
    </main>
  );
}
