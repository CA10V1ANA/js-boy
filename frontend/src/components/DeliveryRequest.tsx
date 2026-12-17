import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { message as t } from '../i18n';
import { domainLabel } from '../i18n/domain';
import type { Endereco } from '../pages/EnderecosPage';
import type { SolicitacaoEntrega } from '../types/p2';
import { dueDate } from '../utils/clientBalances';
import { formatPhone } from '../utils/inputMasks';

function Field({ label, children, full, required }: { label: string; children: ReactNode; full?: boolean; required?: boolean }) {
  return <div className={'field' + (full ? ' full' : '')}><label>{label}{required && <em aria-hidden> *</em>}{children}</label></div>;
}

export function RequestSuccess({ code, restart }: { code: string; restart: () => void }) {
  return <section className="card success" role="status">
    <svg className="check-svg" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="45"/><path d="M29 51l14 14 28-31"/></svg>
    <h3>{t('portal.web.sent')}</h3><p>{t('portal.web.success')}</p>
    {code && <span className="proto-code">{code}</span>}
    <div className="acts"><Link className="btn btn-primary" to="/portal/entregas">{t('portal.web.see')}</Link>
      <button className="btn btn-ghost" onClick={restart}>{t('portal.web.another')}</button></div>
  </section>;
}

const slots = ['08:00–10:00','10:00–12:00','13:00–15:00','15:00–17:00'];
const weights = ['≤ 1 kg','1–5 kg','5–10 kg','> 10 kg'];
export function DeliveryRequest({ initial, addresses, onSend, busy, error, onClose, adjusted }: {
  initial: SolicitacaoEntrega; addresses: Endereco[]; busy: boolean; error?: string;
  onSend: (value: SolicitacaoEntrega) => void; onClose: () => void; adjusted?: string;
}) {
  const [step,setStep] = useState(1);
  const [request,setRequest] = useState(initial);
  const [refs,setRefs] = useState(['','']);
  const [weight,setWeight] = useState('');
  const [urgent,setUrgent] = useState(false);
  const [day,setDay] = useState(initial.agendadaInicio?.slice(0,10) || '');
  const [slot,setSlot] = useState(initial.agendadaInicio ? 'custom' : '');
  const [problem,setProblem] = useState('');
  const [start,end] = slot === 'custom' ? [request.agendadaInicio,request.agendadaFim]
    : slot ? slot.split('–').map(hour => day + 'T' + hour) : [];
  const update = (patch: Partial<SolicitacaoEntrega>) => {
    setRequest(previous => ({ ...previous,...patch }));
    setProblem('');
  };
  const address = (value:string, index:number) => [value.trim(),refs[index].trim()].filter(Boolean).join(' · ');
  const from = address(request.enderecoOrigem,0);
  const to = address(request.enderecoDestino,1);
  const notes = [request.observacoes.trim(),weight && t('portal.web.weight') + ': ' + weight,
    urgent && t('portal.web.priority') + ': ' + t('portal.web.urgent')].filter(Boolean).join('\n');
  const due = adjusted || start?.slice(0,10);
  const rows = [
    [t('portal.resumo.coleta'),[from,request.bairroOrigem].filter(Boolean).join(' · ')],
    [t('portal.resumo.entrega'),[to,request.bairroDestino].filter(Boolean).join(' · ')],
    [t('portal.cliente.destinatario'),request.destinatarioNome],
    [t('portal.web.phone'),request.destinatarioTelefone],
    [t('portal.cliente.mercadoria'),request.descricaoMercadoria],
    [t('portal.cliente.observacoes'),notes],
    [t('portal.web.time'),start && end && day ? dueDate(start.slice(0,10)) + ' ' + start.slice(11,16) + ' – ' +
      (start.slice(0,10) === end.slice(0,10) ? '' : dueDate(end.slice(0,10)) + ' ') + end.slice(11,16) : t('portal.web.soon')],
    [t('portal.cliente.forma.de.pagamento'),domainLabel(request.formaPagamento)],
    [t('portal.ui.due'),due && (adjusted || day) ? dueDate(due) : t('portal.ui.none')],
  ].map(([label,value]) => <div className="sum-row" key={label}><span>{label}</span><b>{value || '—'}</b></div>);
  function go(next: number) {
    setProblem('');
    setStep(next);
    document.documentElement.scrollTo?.({top:0,behavior:'instant'});
  }
  function advance() {
    if (busy) return;
    if (step === 1 && ![request.enderecoOrigem,request.bairroOrigem,request.enderecoDestino,request.bairroDestino].every(x=>x.trim()))
      return setProblem(t('portal.cliente.preencha.os.enderecos.e.bairros.da.rota.antes.de.continuar'));
    if (step === 2 && (!request.destinatarioNome.trim() || request.destinatarioTelefone.replace(/\D/g,'').length < 10 || !request.descricaoMercadoria.trim()))
      return setProblem(t('portal.cliente.preencha.o.destinatario.um.telefone.valido.e.a.mercadoria.antes.de.c'));
    if (from.length > 180 || to.length > 180 || notes.length > 500) return setProblem(t('portal.web.long'));
    if (step >= 3 && slot && (!start || !end || !(Date.parse(start) > Date.now()) || !(Date.parse(end) > Date.parse(start))))
      return setProblem(t('portal.web.invalid'));
    if (step < 4) return go(step + 1);
    onSend({ ...request, enderecoOrigem:from, enderecoDestino:to, observacoes:notes, agendadaInicio:start, agendadaFim:end });
  }
  const choice = (name:string,label:string,hint:string,selected:boolean,select:()=>void) =>
    <label className="choice"><input type="radio" name={name} checked={selected} onChange={select}/>
      <span className="box"><b>{label}</b><span>{hint}</span></span></label>;
  return <section aria-label={t('navegacao.solicitar.entrega')}>
    <div className="steps-head">{[1,2,3,4].map(n=><span key={n} className={'step-chip ' + (n===step?'on':n<step?'done':'')}
      aria-current={step===n?'step':undefined}><i>{n<step?'✓':n}</i>{t('portal.web.s'+n)}</span>)}</div>
    <div className="progress"><i style={{width:step*25+'%'}}/></div>
    <div className="form-grid">
      <form className="card card-pad" onSubmit={e=>{e.preventDefault();advance()}}>
        <div className="form-pane on" key={step}>
          <h3>{t('portal.web.q'+step)}</h3><p>{t('portal.web.p'+step)}</p>
          {step === 1 && <div className="fields">
            {(['Origem','Destino'] as const).map((side,i)=>{
              const street = i ? 'enderecoDestino':'enderecoOrigem';
              const district = i ? 'bairroDestino':'bairroOrigem';
              return <div className="routeFields" key={side}>
                {!!addresses.length && <Field full label={t(i?'portal.cliente.destino.frequente':'portal.cliente.origem.frequente')}>
                  <select defaultValue="" onChange={event=>{
                    const a=addresses.find(x=>x.id===event.target.value);
                    if (!a) return;
                    update({[street]:a.endereco,[district]:a.bairro,...(i?{
                      destinatarioNome:a.contatoNome || request.destinatarioNome,
                      destinatarioTelefone:formatPhone(a.contatoTelefone || request.destinatarioTelefone)}:{})});
                    setRefs(refs.map((v,n)=>n===i?[a.complemento,a.referencia].filter(Boolean).join(' · '):v));
                  }}><option value="">{t('portal.cliente.selecionar')}</option>
                    {addresses.map(a=><option key={a.id} value={a.id}>{a.apelido}</option>)}</select>
                </Field>}
                <Field label={t(i?'portal.web.drop':'portal.web.pickup')} required full>
                  <input required maxLength={180} autoComplete="street-address" value={request[street]} onChange={e=>update({[street]:e.target.value})}/>
                </Field>
                <Field label={t('portal.web.district'+(i+1))} required>
                  <input required maxLength={80} list="districts" value={request[district]} onChange={e=>update({[district]:e.target.value})}/>
                </Field>
                <Field label={t('portal.web.ref')}><input value={refs[i]} maxLength={120} onChange={e=>setRefs(refs.map((v,n)=>n===i?e.target.value:v))}/></Field>
              </div>;
            })}
            <datalist id="districts">{Array.from(new Set(addresses.map(a=>a.bairro))).map(b=><option key={b} value={b}/>)}</datalist>
            <Field label={t('portal.cliente.distancia.estimada.km')} full>
              <input type="number" step="0.1" min="0" value={request.distanciaKm || ''} onChange={e=>update({distanciaKm:Number(e.target.value)})}/>
            </Field>
          </div>}
          {step === 2 && <div className="fields">
            <Field label={t('portal.web.recipient')} required><input required maxLength={140} value={request.destinatarioNome} onChange={e=>update({destinatarioNome:e.target.value})}/></Field>
            <Field label={t('portal.web.phone')} required><input type="tel" required maxLength={15} placeholder="(85) 90000-0000" value={request.destinatarioTelefone} onChange={e=>update({destinatarioTelefone:formatPhone(e.target.value)})}/></Field>
            <Field label={t('portal.web.kind')} required><input required list="goods" maxLength={255} value={request.descricaoMercadoria} onChange={e=>update({descricaoMercadoria:e.target.value})}/></Field>
            <datalist id="goods">{t('portal.web.items').split(',').map(item=><option key={item} value={item}/>)}</datalist>
            <Field label={t('portal.web.weight')}><select value={weight} onChange={e=>setWeight(e.target.value)}><option value="">—</option>{weights.map(w=><option key={w}>{w}</option>)}</select></Field>
            <Field label={t('portal.web.notes')} full><textarea maxLength={500} value={request.observacoes} onChange={e=>update({observacoes:e.target.value})}/></Field>
          </div>}
          {step === 3 && <div className="fields">
            <Field label={t('portal.web.date')}><input type="date" disabled={slot==='custom'} required={!!slot} value={day} onChange={e=>{setDay(e.target.value);if(!slot && e.target.value)setSlot(slots[0])}}/></Field>
            <Field label={t('portal.web.time')}><select value={slot} onChange={e=>{setSlot(e.target.value);if(!e.target.value)setDay('');else if(e.target.value==='custom')setDay(request.agendadaInicio?.slice(0,10) || '')}}>
              <option value="">{t('portal.web.soon')}</option>{slots.map(s=><option key={s}>{s}</option>)}<option value="custom">{t('portal.web.custom')}</option></select></Field>
            {slot==='custom' && <>
              <Field label={t('portal.cliente.inicio.agendado.opcional')}><input required type="datetime-local" value={request.agendadaInicio || ''} onChange={e=>{setDay(e.target.value.slice(0,10));update({agendadaInicio:e.target.value})}}/></Field>
              <Field label={t('portal.cliente.fim.agendado.opcional')}><input required type="datetime-local" value={request.agendadaFim || ''} onChange={e=>update({agendadaFim:e.target.value})}/></Field>
            </>}
            <div className="field full"><strong>{t('portal.web.priority')}</strong><div className="choice-grid">
              {choice('priority','Normal',t('portal.web.normalNote'),!urgent,()=>setUrgent(false))}
              {choice('priority',t('portal.web.urgent'),t('portal.web.urgentNote'),urgent,()=>setUrgent(true))}
            </div></div>
            <div className="field full"><strong>{t('portal.cliente.forma.de.pagamento')}</strong><div className="choice-grid">
              {choice('payment','Pix',t('portal.web.pixNote'),request.formaPagamento==='PIX',()=>update({formaPagamento:'PIX'}))}
              {choice('payment',domainLabel('DINHEIRO'),t('portal.web.cashNote'),request.formaPagamento!=='PIX',()=>update({formaPagamento:'DINHEIRO'}))}
            </div></div>
          </div>}
          {step===4 && <div className="review-list">{rows}</div>}
        </div>
        {(problem || error) && <p className="errorMessage" role="alert">{problem || error}</p>}
        <div className="form-nav">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={()=>step===1?onClose():go(step-1)}>{t('portal.cliente.voltar')}</button>
          <button key={step} type="submit" className="btn btn-primary" disabled={busy}>{t(busy?'comum.enviando':step===4?'portal.cliente.enviar.solicitacao':'portal.web.continue')}</button>
        </div>
      </form>
      <aside className="card summary-card"><h3>{t('portal.web.summary')}</h3><div>{rows}</div>
        <div className="sum-note"><b>{t('portal.web.note')}. </b>{t('portal.web.p4')}</div></aside>
    </div>
  </section>;
}
