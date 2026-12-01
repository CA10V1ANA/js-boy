import { Check, Plus, UserPlus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, HTMLInputTypeAttribute } from 'react';
import { formatPhone, onlyDigits } from '../../utils/inputMasks';
import type { Cliente, CriarEntrega, Entrega, Entregador, OwnerOperations } from './ownerOperations';

const emptyFields = {
  coleta: '', destino: '', destinatario: '', telefoneDestinatario: '', mercadoria: '', valor: '', entregadorId: '',
};

type DeliveryField = Exclude<keyof typeof emptyFields, 'entregadorId'>;

const deliveryFields: Array<{
  name: DeliveryField;
  label: string;
  maxLength: number;
  type?: HTMLInputTypeAttribute;
  inputMode?: 'tel' | 'decimal';
  placeholder?: string;
}> = [
  { name: 'coleta', label: 'Endereço de coleta', maxLength: 240 },
  { name: 'destino', label: 'Endereço de destino', maxLength: 240 },
  { name: 'destinatario', label: 'Nome do destinatário', maxLength: 140 },
  { name: 'telefoneDestinatario', label: 'Telefone do destinatário', maxLength: 30, type: 'tel', inputMode: 'tel', placeholder: '(00) 00000-0000' },
  { name: 'mercadoria', label: 'Mercadoria', maxLength: 500 },
  { name: 'valor', label: 'Valor da entrega (R$)', maxLength: 24, inputMode: 'decimal', placeholder: '0,00' },
];

const requiredFieldErrors: Record<DeliveryField, string> = {
  coleta: 'Informe o endereço de coleta.',
  destino: 'Informe o endereço de destino.',
  destinatario: 'Informe o nome do destinatário.',
  telefoneDestinatario: 'Informe o telefone com DDD.',
  mercadoria: 'Informe o que será transportado.',
  valor: 'Informe um valor de R$ 0,00 a R$ 9.999.999,99.',
};

function normalizePhone(value: string) {
  const digits = onlyDigits(value);
  return /^55\d{10,11}$/.test(digits) ? digits.slice(2) : digits;
}

function isPhone(value: string) {
  return /^\d{10,11}$/.test(value);
}

function isPhoneSearch(value: string) {
  return /^\+?[\d\s().-]+$/.test(value) && /\d/.test(value);
}

function searchTerm(value: string) {
  const trimmed = value.trim();
  return isPhoneSearch(trimmed) ? normalizePhone(trimmed) : trimmed;
}

function phoneLabel(value: string) {
  const phone = normalizePhone(value);
  return isPhone(phone) ? formatPhone(phone) : value;
}

function readPrice(value: string) {
  const clean = value.trim().replace(/^R\$\s*/, '');
  if (!/^(?:\d+(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)$/.test(clean)) return NaN;

  const normalized = /^\d+\.\d{1,2}$/.test(clean) ? clean : clean.replace(/\./g, '').replace(',', '.');
  return Number(normalized);
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

type SearchResult = { query: string; clients: Cliente[]; error?: string };

export function OwnerDispatchForm({ operations, entregadores, onCreated }: {
  operations: OwnerOperations;
  entregadores: Entregador[];
  onCreated: (entrega: Entrega) => void;
}) {
  const id = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const quickNameInput = useRef<HTMLInputElement>(null);
  const deliveryForm = useRef<HTMLFormElement>(null);
  const saving = useRef(false);
  const requestIds = useRef(new Map<string, string>());
  const [query, setQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [retrySearch, setRetrySearch] = useState(0);
  const [client, setClient] = useState<Cliente | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickAttempted, setQuickAttempted] = useState(false);
  const [quickError, setQuickError] = useState('');
  const [savingClient, setSavingClient] = useState(false);
  const [deliveryAttempted, setDeliveryAttempted] = useState(false);
  const [deliveryError, setDeliveryError] = useState('');
  const [savingDelivery, setSavingDelivery] = useState(false);
  const [fields, setFields] = useState(emptyFields);

  const term = searchTerm(query);
  const result = searchResult?.query === term ? searchResult : null;
  const invalidClient = deliveryAttempted && client === null;
  const quickNameInvalid = quickAttempted && !quickName.trim();
  const quickPhoneInvalid = quickAttempted && !isPhone(normalizePhone(quickPhone));
  const valor = readPrice(fields.valor);
  const invalidFields: Record<DeliveryField, boolean> = {
    coleta: !fields.coleta.trim(),
    destino: !fields.destino.trim(),
    destinatario: !fields.destinatario.trim(),
    telefoneDestinatario: !isPhone(normalizePhone(fields.telefoneDestinatario)),
    mercadoria: !fields.mercadoria.trim(),
    valor: !Number.isFinite(valor) || valor < 0 || valor > 9_999_999.99,
  };

  useEffect(() => {
    if (term.length < 2 || client || quickOpen) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const clients = await operations.buscarClientes(term);
        if (current) setSearchResult({ query: term, clients });
      } catch (error) {
        if (current) {
          setSearchResult({ query: term, clients: [], error: errorMessage(error, 'Não foi possível buscar clientes.') });
        }
      }
    }, 250);

    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [client, operations, quickOpen, retrySearch, term]);

  useEffect(() => {
    if (quickOpen) quickNameInput.current?.focus();
  }, [quickOpen]);

  function selectClient(selected: Cliente) {
    setClient(selected);
    setQuery('');
    setSearchResult(null);
    setQuickOpen(false);
    setQuickName('');
    setQuickPhone('');
    setQuickAttempted(false);
    setQuickError('');
    deliveryForm.current?.querySelector<HTMLInputElement>('[name="coleta"]')?.focus();
  }

  function openQuickClient() {
    const trimmedQuery = query.trim();
    setQuickOpen(true);
    setQuickError('');
    if (isPhoneSearch(trimmedQuery)) setQuickPhone((previous) => previous || trimmedQuery.slice(0, 30));
    else setQuickName((previous) => previous || trimmedQuery);
  }

  function returnToSearch() {
    setClient(null);
    setQuickOpen(false);
    window.requestAnimationFrame(() => searchInput.current?.focus());
  }

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    setQuickAttempted(true);
    setQuickError('');
    const nome = quickName.trim();
    const telefone = normalizePhone(quickPhone);
    if (!nome || !isPhone(telefone)) {
      event.currentTarget.querySelector<HTMLInputElement>(!nome ? '[name="clientName"]' : '[name="clientPhone"]')?.focus();
      return;
    }

    saving.current = true;
    setSavingClient(true);
    try {
      selectClient(await operations.cadastrarCliente(nome, telefone));
    } catch (error) {
      setQuickError(errorMessage(error, 'Não foi possível cadastrar o cliente. Tente novamente.'));
    } finally {
      saving.current = false;
      setSavingClient(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    setDeliveryAttempted(true);
    setDeliveryError('');
    if (!client) {
      (quickOpen ? quickNameInput : searchInput).current?.focus();
      return;
    }

    const firstInvalid = deliveryFields.find(({ name }) => invalidFields[name]);
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${firstInvalid.name}"]`)?.focus();
      return;
    }

    const payload: Omit<CriarEntrega, 'solicitacaoId'> = {
      clienteId: client.id,
      coleta: fields.coleta.trim(),
      destino: fields.destino.trim(),
      destinatario: fields.destinatario.trim(),
      telefoneDestinatario: normalizePhone(fields.telefoneDestinatario),
      mercadoria: fields.mercadoria.trim(),
      valor,
      entregadorId: fields.entregadorId || null,
    };
    const key = JSON.stringify(payload);

    saving.current = true;
    setSavingDelivery(true);
    let created: Entrega;
    try {
      const solicitacaoId = requestIds.current.get(key) ?? crypto.randomUUID();
      requestIds.current.set(key, solicitacaoId);
      created = await operations.criarEntrega({ ...payload, solicitacaoId });
    } catch (error) {
      setDeliveryError(errorMessage(error, 'Não foi possível criar a entrega. Tente novamente.'));
      return;
    } finally {
      saving.current = false;
      setSavingDelivery(false);
    }

    requestIds.current.clear();
    setDeliveryAttempted(false);
    setClient(null);
    setFields(emptyFields);
    onCreated(created);
  }

  return (
    <div className="ownerDispatchForm">
      <section className="ownerDispatchSection" aria-labelledby={`${id}-client-title`}>
        <h3 id={`${id}-client-title`}>Cliente</h3>
        {client ? (
          <div className="ownerSelectedCustomer">
            <div><strong>{client.nome}</strong><div>{phoneLabel(client.telefone)}</div></div>
            <button className="secondaryButton" type="button" disabled={savingDelivery} onClick={returnToSearch}>Trocar cliente</button>
          </div>
        ) : (
          <>
            <div className="ownerCustomerLookup">
              <label htmlFor={`${id}-search`}>Buscar cliente</label>
              <input
                id={`${id}-search`}
                ref={searchInput}
                type="search"
                autoComplete="off"
                maxLength={140}
                placeholder="Nome ou telefone"
                value={query}
                disabled={quickOpen}
                aria-invalid={invalidClient || undefined}
                aria-describedby={invalidClient ? `${id}-client-error` : undefined}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  setQuery(nextQuery);
                  if (searchTerm(nextQuery) !== term) setSearchResult(null);
                }}
              />
            </div>
            {invalidClient && <span id={`${id}-client-error`} className="fieldError" role="alert">Selecione ou cadastre o cliente para continuar.</span>}
            {!quickOpen && term.length >= 2 && (
              <div className="ownerCustomerResults">
                {!result && <span className="formHelp" role="status">Buscando clientes…</span>}
                {result?.error && (
                  <div className="ownerInlineActions">
                    <span className="fieldError" role="alert">{result.error}</span>
                    <button
                      className="secondaryButton"
                      type="button"
                      onClick={() => { setSearchResult(null); setRetrySearch((previous) => previous + 1); }}
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}
                {result && !result.error && result.clients.length === 0 && <span className="formHelp" role="status">Nenhum cliente encontrado.</span>}
                {result?.clients.map((option) => (
                  <button className="ownerCustomerOption" key={option.id} type="button" onClick={() => selectClient(option)}>
                    <strong>{option.nome}</strong><span>{phoneLabel(option.telefone)}</span>
                  </button>
                ))}
              </div>
            )}
            {quickOpen ? (
              <form className="ownerQuickCustomer" onSubmit={saveClient} noValidate aria-busy={savingClient}>
                <div className="formGrid ownerDispatchFields">
                  <label>
                    <span id={`${id}-quick-name`}>Nome do cliente</span>
                    <input
                      ref={quickNameInput}
                      name="clientName"
                      autoComplete="off"
                      maxLength={140}
                      required
                      value={quickName}
                      disabled={savingClient}
                      aria-labelledby={`${id}-quick-name`}
                      aria-invalid={quickNameInvalid || undefined}
                      aria-describedby={quickNameInvalid ? `${id}-quick-name-error` : undefined}
                      onChange={(event) => setQuickName(event.target.value)}
                    />
                    {quickNameInvalid && <span id={`${id}-quick-name-error`} className="fieldError">Informe o nome do cliente.</span>}
                  </label>
                  <label>
                    <span id={`${id}-quick-phone`}>Telefone do cliente</span>
                    <input
                      name="clientPhone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      maxLength={30}
                      required
                      placeholder="(00) 00000-0000"
                      value={quickPhone}
                      disabled={savingClient}
                      aria-labelledby={`${id}-quick-phone`}
                      aria-invalid={quickPhoneInvalid || undefined}
                      aria-describedby={quickPhoneInvalid ? `${id}-quick-phone-error` : undefined}
                      onChange={(event) => setQuickPhone(event.target.value)}
                    />
                    {quickPhoneInvalid && <span id={`${id}-quick-phone-error`} className="fieldError">Informe o telefone com DDD.</span>}
                  </label>
                </div>
                {quickError && <div className="portalInlineError" role="alert">{quickError}</div>}
                <div className="ownerInlineActions">
                  <button className="primaryButton" type="submit" disabled={savingClient}>
                    <Check size={17} aria-hidden="true" /> {savingClient ? 'Salvando…' : 'Salvar e selecionar'}
                  </button>
                  <button className="secondaryButton" type="button" disabled={savingClient} onClick={returnToSearch}>Voltar à busca</button>
                </div>
              </form>
            ) : (
              <button className="secondaryButton" type="button" onClick={openQuickClient}><UserPlus size={17} aria-hidden="true" /> Cadastrar cliente</button>
            )}
          </>
        )}
      </section>

      <form ref={deliveryForm} aria-label="Nova entrega" noValidate onSubmit={submit} aria-busy={savingDelivery}>
        <section className="ownerDispatchSection" aria-labelledby={`${id}-route-title`}>
          <h3 id={`${id}-route-title`}>Dados da entrega</h3>
          <div className="formGrid ownerDispatchFields">
            {deliveryFields.map(({ label, name, ...input }) => {
              const invalid = deliveryAttempted && invalidFields[name];
              const labelId = `${id}-${name}-label`;
              const errorId = `${id}-${name}-error`;
              return (
                <label key={name}>
                  <span id={labelId}>{label}</span>
                  <input
                    {...input}
                    name={name}
                    autoComplete="off"
                    required
                    value={fields[name]}
                    disabled={savingDelivery}
                    aria-labelledby={labelId}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? errorId : undefined}
                    onChange={(event) => setFields((current) => ({ ...current, [name]: event.target.value }))}
                  />
                  {invalid && <span id={errorId} className="fieldError">{requiredFieldErrors[name]}</span>}
                </label>
              );
            })}
            <label className="ownerDispatchWide">
              Entregador (opcional)
              <select value={fields.entregadorId} disabled={savingDelivery} onChange={(event) => setFields((current) => ({ ...current, entregadorId: event.target.value }))}>
                <option value="">Designar depois</option>
                {entregadores.map((entregador) => <option key={entregador.id} value={entregador.id}>{entregador.nome}</option>)}
              </select>
            </label>
          </div>
          {deliveryError && <div className="portalInlineError" role="alert">{deliveryError}</div>}
          <div className="ownerDispatchSubmit">
            <button className="primaryButton" type="submit" disabled={savingClient || savingDelivery}>
              <Plus size={17} aria-hidden="true" /> {savingDelivery ? 'Criando…' : 'Criar entrega'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
