import { FormEvent, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Mail, MessageCircle, X } from 'lucide-react';
import { DemoRequest, ProductSystem } from '../types/portal';

interface DemoModalProps {
  isOpen: boolean;
  companyName: string;
  contactEmail: string;
  contactWhatsapp: string;
  systems: ProductSystem[];
  preselectedSystem?: string;
  onClose: () => void;
  onSubmitRequest: (request: DemoRequest) => void;
}

export function DemoModal({
  isOpen,
  companyName,
  contactEmail,
  contactWhatsapp,
  systems,
  preselectedSystem,
  onClose,
  onSubmitRequest,
}: DemoModalProps) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [systemInterest, setSystemInterest] = useState('Todas as soluções');
  const [preferredTime, setPreferredTime] = useState('Manhã (08h às 12h)');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<DemoRequest | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSubmitted(null);
      setSystemInterest(preselectedSystem || 'Todas as soluções');
    }
  }, [isOpen, preselectedSystem]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !phone.trim()) {
      setError('Informe pelo menos seu nome e telefone/WhatsApp.');
      return;
    }

    const request: DemoRequest = {
      id: `demo-${Date.now()}`,
      name: name.trim(),
      company: company.trim(),
      phone: phone.trim(),
      email: email.trim(),
      systemInterest,
      preferredTime,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    onSubmitRequest(request);
    setSubmitted(request);
    setName('');
    setCompany('');
    setPhone('');
    setEmail('');
    setNotes('');
  };

  const buildMessageText = (req: DemoRequest) => {
    const lines = [
      `Solicitação de Demonstração — ${companyName}`,
      '',
      `Nome: ${req.name}`,
      req.company ? `Empresa: ${req.company}` : null,
      `WhatsApp/Telefone: ${req.phone}`,
      req.email ? `E-mail: ${req.email}` : null,
      `Solução de interesse: ${req.systemInterest}`,
      `Melhor horário: ${req.preferredTime}`,
      req.notes ? `Observações: ${req.notes}` : null,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const whatsappDigits = contactWhatsapp.replace(/\D/g, '');
  const mailRecipient = contactEmail.trim() || 'ftrsolucoesemtecnologia@gmail.com';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05080F]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0E1422] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2
              id="demo-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white truncate"
            >
              Agende uma demonstração
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="h-9 w-9 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto panel-scroll p-6">
          {submitted ? (
            <div className="text-center space-y-5 py-2">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Solicitação registrada
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Envie os dados diretamente para nossa equipe pelos canais abaixo:
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                {whatsappDigits && (
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(buildMessageText(submitted))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Enviar pelo WhatsApp</span>
                  </a>
                )}

                <a
                  href={`mailto:${mailRecipient}?subject=${encodeURIComponent(`Demonstração — ${submitted.systemInterest} (${submitted.name})`)}&body=${encodeURIComponent(buildMessageText(submitted))}`}
                  className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Enviar por E-mail</span>
                </a>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer pt-2"
              >
                Fechar
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg text-xs font-medium bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Nome completo *
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Empresa
                  </span>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Nome da empresa"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    WhatsApp / Telefone *
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    E-mail
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@empresa.com.br"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Solução de interesse
                  </span>
                  <select
                    value={systemInterest}
                    onChange={(e) => setSystemInterest(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="Todas as soluções">Todas as soluções</option>
                    {systems.map((sys) => (
                      <option key={sys.id} value={sys.name}>
                        {sys.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Melhor horário
                  </span>
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="Manhã (08h às 12h)">Manhã (08h às 12h)</option>
                    <option value="Tarde (13h às 18h)">Tarde (13h às 18h)</option>
                    <option value="Noite (após 18h)">Noite (após 18h)</option>
                    <option value="A combinar">A combinar</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Observações
                </span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Conte rapidamente o que precisa."
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] resize-none"
                />
              </label>

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Solicitar demonstração
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
