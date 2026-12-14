import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { ContaClienteEdicao } from './ContaClienteEdicao';
import { api } from '../services/api';
import type { Cliente } from '../types';

const mocks = vi.hoisted(() => ({ atualizarPerfil: vi.fn(), pdf: vi.fn(), save: vi.fn() }));
vi.mock('../reports/personalDataPdf', () => ({ createPersonalDataPdf: mocks.pdf }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => mocks }));
vi.mock('../services/api', () => ({ api: { get: vi.fn(), patch: vi.fn(), put: vi.fn(), post: vi.fn() } }));
vi.mock('./GoogleLoginButton', () => ({ GoogleLoginButton: () => null }));
const cliente: Cliente = { id: 'customer', nome: 'Cliente Teste', email: 'contato@example.invalid', telefone: '85999990000',
  whatsapp: '85999990000', documento: '', cep: '60000000', logradouro: 'Rua A', numero: '10', semNumero: false,
  endereco: 'Rua A, 10', bairro: 'Centro', cidade: 'Fortaleza', estado: 'CE', complemento: '', ativo: true,
  criadoEm: '2026-10-15T12:00:00Z', versao: 2 };
const clienteSemEndereco: Cliente = { ...cliente, cep: '', endereco: '', logradouro: '', numero: '', bairro: '' };
beforeEach(() => { vi.clearAllMocks(); vi.mocked(api.get).mockResolvedValue({ data: { emailAtivo: true } }); });

it('baixa os dados autorizados da própria conta como PDF', async () => {
  const user = userEvent.setup();
  const data = { cliente: { nome: cliente.nome }, entregas: [] };
  mocks.pdf.mockResolvedValue({ save: mocks.save });
  vi.mocked(api.get).mockImplementation(async url => ({ data: url === '/cliente/privacidade/exportar' ? data : { emailAtivo: true } }));
  render(<ContaClienteEdicao cliente={cliente} onChange={vi.fn()} />);
  await user.click(screen.getByText('Preferências e privacidade'));
  await user.click(screen.getByRole('button', { name: 'Baixar meus dados em PDF' }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('js-boy-meus-dados.pdf'));
  expect(api.get).toHaveBeenCalledWith('/cliente/privacidade/exportar');
  expect(mocks.pdf).toHaveBeenCalledWith(data);
  expect(await screen.findByText('PDF dos seus dados gerado com sucesso.')).toBeInTheDocument();
});

it('informa falha na exportação sem salvar PDF parcial', async () => {
  const user = userEvent.setup();
  mocks.pdf.mockRejectedValueOnce(new Error('Falha no PDF'));
  render(<ContaClienteEdicao cliente={cliente} onChange={vi.fn()} />);
  await user.click(screen.getByText('Preferências e privacidade'));
  await user.click(screen.getByRole('button', { name: 'Baixar meus dados em PDF' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível exportar');
  expect(mocks.save).not.toHaveBeenCalled();
});

it('salva e-mail, documento e endereço diretamente e atualiza a identidade local', async () => {
  const user = userEvent.setup(); const onChange = vi.fn();
  const atualizado = { ...cliente, email: 'novo@example.invalid', documento: '52998224725', logradouro: 'Rua Nova', versao: 3 };
  vi.mocked(api.patch).mockResolvedValue({ data: atualizado });
  render(<ContaClienteEdicao cliente={cliente} onChange={onChange} />);
  await user.clear(screen.getByLabelText('E-mail de acesso'));
  await user.type(screen.getByLabelText('E-mail de acesso'), atualizado.email);
  await user.type(screen.getByLabelText('CPF ou CNPJ'), atualizado.documento);
  await user.clear(screen.getByLabelText('Rua ou avenida'));
  await user.type(screen.getByLabelText('Rua ou avenida'), 'Rua Nova');
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/cliente/me', expect.objectContaining({
    email: atualizado.email, documento: '52998224725', logradouro: 'Rua Nova', telefone: '85999990000',
  }), { headers: { 'If-Match': 2 } }));
  expect(api.post).not.toHaveBeenCalled();
  expect(onChange).toHaveBeenCalledWith(atualizado);
  expect(mocks.atualizarPerfil).toHaveBeenCalledWith({ nome: cliente.nome, email: atualizado.email });
  expect(await screen.findByText('Dados atualizados com sucesso.')).toBeInTheDocument();
});

it('salva telefone em uma conta que ainda não tem endereço', async () => {
  const user = userEvent.setup();
  vi.mocked(api.patch).mockResolvedValue({ data: { ...clienteSemEndereco, telefone: '85988887777' } });
  render(<ContaClienteEdicao cliente={clienteSemEndereco} onChange={vi.fn()} />);

  const telefone = screen.getByLabelText('Telefone');
  await user.clear(telefone);
  await user.type(telefone, '85988887777');
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

  expect(await screen.findByText('Dados atualizados com sucesso.')).toBeInTheDocument();
  expect(api.patch).toHaveBeenCalledWith('/cliente/me', {
    cidade: 'Fortaleza', estado: 'CE', email: cliente.email, telefone: '85988887777',
    whatsapp: cliente.whatsapp, documento: '',
  }, { headers: { 'If-Match': 2 } });
});

it('pede número e bairro quando a pessoa começa a informar seu endereço', async () => {
  const user = userEvent.setup();
  render(<ContaClienteEdicao cliente={clienteSemEndereco} onChange={vi.fn()} />);

  await user.type(screen.getByLabelText('Rua ou avenida'), 'Rua Nova');
  expect(screen.getByLabelText('Número')).toBeRequired();
  expect(screen.getByLabelText('Bairro')).toBeRequired();
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

  expect(api.patch).not.toHaveBeenCalled();
});

it('preserva o número ao alternar endereço sem número e mantém a edição quando há conflito', async () => {
  const user = userEvent.setup();
  vi.mocked(api.patch).mockRejectedValue(new Error('conflict'));
  render(<ContaClienteEdicao cliente={cliente} onChange={vi.fn()} />);
  await user.click(screen.getByLabelText('Endereço sem número'));
  expect(screen.getByLabelText('Número')).toBeDisabled();
  await user.click(screen.getByLabelText('Endereço sem número'));
  expect(screen.getByLabelText('Número')).toHaveValue('10');
  await user.clear(screen.getByLabelText('Telefone'));
  await user.type(screen.getByLabelText('Telefone'), '85988887777');
  await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar');
  expect(screen.getByLabelText('Telefone')).toHaveValue('(85) 98888-7777');
});

it('anuncia a falha de exportação de dados como erro', async () => {
  const user = userEvent.setup();
  vi.mocked(api.get).mockImplementation(async (url) => {
    if (url === '/cliente/notificacoes/preferencias') return { data: { emailAtivo: true } };
    throw new Error('exportação indisponível');
  });
  render(<ContaClienteEdicao cliente={cliente} onChange={vi.fn()} />);

  await user.click(screen.getByText('Preferências e privacidade'));
  await user.click(screen.getByRole('button', { name: 'Baixar meus dados em PDF' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível exportar');
  expect(api.get).toHaveBeenCalledWith('/cliente/privacidade/exportar');
  expect(mocks.save).not.toHaveBeenCalled();
});
