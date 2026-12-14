"use client";

/**
 * Chatbot de respostas prontas do site da Nutri Poliana Campos.
 *
 * Sem IA externa e sem backend: as respostas vêm apenas do conteúdo já
 * publicado no site (LandingPage). O bot nunca dá orientação nutricional
 * individual — nesses casos, encaminha para o WhatsApp.
 *
 * ATENÇÃO — VALORES DE REFERÊNCIA DE MERCADO (revisar com a Poliana
 * antes de merge/deploy): a pedido do José, os placeholders de valores
 * foram preenchidos com referência de mercado de Salvador (consultas de
 * nutricionista comumente entre R$ 150–280; referência FNN 2026 de
 * R$ 214,28; retorno tipicamente 50–70% da primeira consulta):
 * primeira consulta R$ 220, retorno R$ 130 em até 30 dias, pagamento
 * via Pix/cartão, atendimento particular com recibo para reembolso e
 * duração de cerca de 60 minutos. O bot AFIRMA esses valores nas
 * respostas, então a Poliana precisa confirmar/ajustar antes de ir ao ar.
 *
 * TODO restante (não inventar): endereço do consultório presencial e
 * dias/horários de atendimento — enquanto não confirmados, o bot
 * encaminha essa pergunta para o WhatsApp.
 */

import { useEffect, useRef, useState } from "react";
import { BotMessageSquare, Send, X } from "lucide-react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

// Mesma identidade visual da LandingPage.
const GOLD = "#e0cf31";
const GREEN = "#173f35";
const GREEN_DARK = "#0f3028";
const CREAM = "#f6f2e9";
const ORANGE = "#c87942";
const ORANGE_DARK = "#a0612c";
const INK = "#17211e";
const MUTED = "#6b746f";
const LINE = "#ddd8cc";
const SANS = 'var(--font-dm-sans), "DM Sans", Arial, sans-serif';

// Campos do formulário: tamanho explícito para o label não herdar o
// tamanho padrão do tema (1rem), desproporcional ao resto do chat.
const FIELD_SX = {
  "& .MuiInputLabel-root": { fontSize: 14, lineHeight: 1.4 },
  "& .MuiInputBase-input": { fontSize: 14,  height: "2.4em" },
} as const;

// Mesmo número já usado nos botões de WhatsApp da LandingPage.
const WHATSAPP_NUMBER = "5571996553137";

const whatsappLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

type Message = { from: "bot" | "user"; text: string };

const GREETING =
  "Olá! Sou o assistente virtual da Poliana. Posso ajudar com informações sobre consultas, valores e agendamento. Para orientação nutricional individual, quem responde é ela mesma, pelo WhatsApp.";

const ANSWERS = {
  comoFunciona:
    "A primeira consulta dura cerca de 60 minutos. O acompanhamento começa com uma avaliação completa da sua rotina, hábitos, preferências e objetivos. A partir daí, a Poliana monta uma estratégia personalizada — sem dieta pronta — e acompanha sua evolução com ajustes quando necessário. O atendimento pode ser online, por videochamada, ou presencial. Quer que eu te passe para o WhatsApp para agendar?",
  // Valores de referência de mercado — Poliana confirmar/ajustar antes do deploy.
  valores:
    "A primeira consulta é R$ 220 e o retorno, R$ 130, em até 30 dias. O pagamento pode ser via Pix ou cartão. O atendimento é particular, com recibo para você solicitar reembolso ao seu plano, se ele oferecer. Quer que eu te passe para o WhatsApp para agendar?",
  // TODO: substituir pelo endereço e horários reais quando confirmados.
  onde:
    "O atendimento é online, por videochamada, e também presencial. O endereço e os horários são confirmados no WhatsApp ao agendar. Quer que eu te encaminhe?",
  individual:
    "Isso depende da sua avaliação individual — vou te passar para ela no WhatsApp, que responde pessoalmente.",
  fallback:
    "Não tenho essa resposta por aqui, e prefiro não inventar. Posso ajudar com agendamento, valores ou como funciona o acompanhamento — ou te passar direto para o WhatsApp.",
};

const QUICK_REPLIES = [
  { label: "Agendar consulta", action: "agendar" },
  { label: "Dúvidas", action: "duvidas" },
  { label: "Valores e convênios", action: "valores" },
  { label: "Como funciona", action: "comoFunciona" },
  { label: "Falar no WhatsApp", action: "whatsapp" },
] as const;

// Perguntas frequentes mostradas ao tocar em "Dúvidas"; reaproveitam
// as mesmas respostas prontas (sem inventar nada novo).
const DOUBT_REPLIES = [
  { label: "Quanto custa a consulta?", action: "valores" },
  { label: "Atende por convênio?", action: "valores" },
  { label: "Atende online?", action: "onde" },
  { label: "Como funciona a primeira consulta?", action: "comoFunciona" },
  { label: "Onde fica o consultório?", action: "onde" },
] as const;

type QuickAction =
  | (typeof QUICK_REPLIES)[number]["action"]
  | (typeof DOUBT_REPLIES)[number]["action"];

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Casa a pergunta livre com uma resposta pronta; nunca inventa. */
function answerFor(raw: string): { text: string; action?: QuickAction } {
  const text = normalize(raw);

  // Orientação nutricional individual: sempre encaminha.
  if (
    /(dieta|caloria|emagrec|suplemento|exame|posso comer|devo comer|carboidrato|proteina|jejum|cardapio|peso)/.test(
      text,
    )
  ) {
    return { text: ANSWERS.individual, action: "whatsapp" };
  }
  if (/(duracao|dura|quanto tempo)/.test(text)) {
    return { text: ANSWERS.comoFunciona };
  }
  if (/(valor|preco|custa|quanto|convenio|plano de saude|pagamento|pix|cartao|retorno)/.test(text)) {
    return { text: ANSWERS.valores };
  }
  if (/(agendar|marcar|consulta|horario disponivel|vaga)/.test(text)) {
    return { text: "", action: "agendar" };
  }
  if (/(online|videochamada|presencial|onde|endereco|local|fica)/.test(text)) {
    return { text: ANSWERS.onde };
  }
  if (/(como funciona|primeira|metodo|acompanhamento|duracao|dura)/.test(text)) {
    return { text: ANSWERS.comoFunciona };
  }
  if (/(whatsapp|falar|contato|telefone)/.test(text)) {
    return { text: "", action: "whatsapp" };
  }
  return { text: ANSWERS.fallback };
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", text: GREETING },
    {
      from: "bot",
      text: "Tem alguma dúvida? Escolha uma pergunta frequente abaixo ou escreva a sua.",
    },
  ]);
  const [showDoubts, setShowDoubts] = useState(true);
  const [input, setInput] = useState("");
  const [collecting, setCollecting] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    // Sempre traz a mensagem mais recente para a área visível.
    const log = logRef.current;
    if (log) {
      requestAnimationFrame(() =>
        log.scrollTo({ top: log.scrollHeight, behavior: "smooth" }),
      );
    }
  }, [messages, collecting, showDoubts, open]);

  const push = (from: Message["from"], text: string) =>
    setMessages((prev) => [...prev, { from, text }]);

  const openWhatsApp = (message: string) =>
    window.open(whatsappLink(message), "_blank", "noopener,noreferrer");

  const handleAction = (action: QuickAction, label: string) => {
    push("user", label);
    // Ao escolher uma resposta, recolhe as perguntas frequentes para a
    // área de mensagens ficar livre para ler a resposta por completo.
    // O botão "Dúvidas" reabre a lista.
    if (action !== "duvidas") setShowDoubts(false);
    if (action === "duvidas") {
      setShowDoubts(true);
      push(
        "bot",
        "Claro! Escolha uma pergunta frequente abaixo ou escreva a sua dúvida. Para orientação nutricional individual, quem responde é a Poliana, pelo WhatsApp.",
      );
    } else if (action === "whatsapp") {
      push("bot", "Te levo para o WhatsApp agora. Até já!");
      openWhatsApp(
        "Olá! Quero saber como funciona o acompanhamento nutricional.",
      );
    } else if (action === "agendar") {
      setCollecting(true);
      push(
        "bot",
        "Perfeito! Me passa só seu nome e WhatsApp que eu já te encaminho para agendar. Não precisa mandar peso, exame ou diagnóstico por aqui.",
      );
    } else {
      push("bot", ANSWERS[action]);
    }
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    push("user", text);
    const { text: answer, action } = answerFor(text);
    if (action === "agendar") {
      setCollecting(true);
      push(
        "bot",
        "Perfeito! Me passa só seu nome e WhatsApp que eu já te encaminho para agendar.",
      );
    } else if (action === "whatsapp") {
      push("bot", ANSWERS.individual);
      openWhatsApp(text);
    } else {
      push("bot", answer);
    }
  };

  const phoneDigits = phone.replace(/\D/g, "");
  const canSubmitLead =
    name.trim().length >= 2 && phoneDigits.length >= 10 && consent;

  const submitLead = () => {
    if (!canSubmitLead) return;
    openWhatsApp(
      `Olá! Sou ${name.trim()} e quero agendar uma consulta nutricional. Meu WhatsApp é ${phone.trim()}.`,
    );
    setCollecting(false);
    push("bot", "Pronto! Te encaminhei para o WhatsApp com a mensagem preenchida.");
  };

  return (
    <Box sx={{ fontFamily: SANS }}>
      {open && (
        <Paper
          role="dialog"
          aria-label="Assistente virtual"
          elevation={0}
          sx={{
            position: "fixed",
            right: { xs: 12, sm: 22 },
            bottom: { xs: "calc(144px + env(safe-area-inset-bottom))", sm: 164 },
            width: { xs: "calc(100vw - 24px)", sm: 380 },
            maxWidth: 380,
            // Painel alto de propósito: a área de respostas precisa caber
            // a mensagem inteira, não uma faixinha rolável. No mobile usa
            // quase toda a altura, mantendo margem no topo e os botões
            // flutuantes livres abaixo.
            height: {
              xs: "calc(100dvh - 160px - env(safe-area-inset-bottom))",
              sm: "min(680px, calc(100dvh - 180px))",
            },
            maxHeight: {
              xs: "calc(100dvh - 160px - env(safe-area-inset-bottom))",
              sm: "min(680px, calc(100dvh - 180px))",
            },
            display: "flex",
            flexDirection: "column",
            borderRadius: "20px",
            border: `1px solid ${LINE}`,
            overflow: "hidden",
            boxShadow: "0 18px 50px rgba(23,63,53,.25)",
            zIndex: 31,
            bgcolor: "#fff",
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ bgcolor: ORANGE_DARK, color: "#fff", px: 2.25, py: 1.5, flexShrink: 0 }}
          >
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
                Nutri Poliana Campos
              </Typography>
              <Typography sx={{ fontSize: 12, color: "#c8d1cd" }}>
                Assistente virtual
              </Typography>
            </Box>
            <IconButton
              onClick={() => setOpen(false)}
              aria-label="Fechar assistente virtual"
              sx={{ color: "#fff" }}
            >
              <X size={20} />
            </IconButton>
          </Stack>

          <Box
            ref={logRef}
            aria-live="polite"
            sx={{
              // Ocupa todo o espaço livre do painel e rola por dentro.
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              px: 2,
              py: 2,
              bgcolor: CREAM,
              display: "flex",
              flexDirection: "column",
              gap: 1.25,
            }}
          >
            {messages.map((message, index) => (
              <Box
                key={index}
                sx={{
                  flexShrink: 0,
                  alignSelf:
                    message.from === "user" ? "flex-end" : "flex-start",
                  maxWidth: "85%",
                  bgcolor: message.from === "user" ? GREEN : "#fff",
                  color: message.from === "user" ? "#fff" : INK,
                  border:
                    message.from === "user" ? "none" : `1px solid ${LINE}`,
                  borderRadius:
                    message.from === "user"
                      ? "16px 16px 4px 16px"
                      : "16px 16px 16px 4px",
                  px: 1.75,
                  py: 1.25,
                }}
              >
                <Typography sx={{ fontSize: 14, lineHeight: 1.55 }}>
                  {message.text}
                </Typography>
              </Box>
            ))}

            {collecting && (
              <Stack
                gap={1.5}
                sx={{
                  flexShrink: 0,
                  bgcolor: "#fff",
                  border: `1px solid ${LINE}`,
                  borderRadius: "16px",
                  p: 2,
                }}
              >
                <TextField
                  label="Seu nome"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  size="small"
                  autoComplete="name"
                  fullWidth
                  sx={FIELD_SX}
                />
                <TextField
                  label="Seu WhatsApp (com DDD)"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  size="small"
                  autoComplete="tel"
                  inputMode="tel"
                  fullWidth
                  sx={FIELD_SX}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                      size="small"
                      sx={{ color: GREEN, "&.Mui-checked": { color: GREEN } }}
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: 12, color: MUTED }}>
                      Autorizo o uso do meu nome e WhatsApp apenas para
                      contato sobre o agendamento.
                    </Typography>
                  }
                />
                <Button
                  onClick={submitLead}
                  disabled={!canSubmitLead}
                  variant="contained"
                  disableElevation
                  sx={{
                    bgcolor: GREEN,
                    borderRadius: "100px",
                    fontWeight: 700,
                    textTransform: "none",
                    "&:hover": { bgcolor: GREEN_DARK },
                  }}
                >
                  Enviar pelo WhatsApp
                </Button>
              </Stack>
            )}
          </Box>

          <Stack
            direction="row"
            flexWrap="wrap"
            gap={0.75}
            sx={{ px: 2, pt: 1, bgcolor: "#fff", flexShrink: 0 }}
          >
            {QUICK_REPLIES.map(({ label, action }) => (
              <Button
                key={action}
                onClick={() => handleAction(action, label)}
                size="small"
                variant="outlined"
                sx={{
                  borderRadius: "100px",
                  borderColor: LINE,
                  color: GREEN,
                  fontWeight: 600,
                  fontSize: 12,
                  px: 1.25,
                  py: 0.4,
                  minHeight: 30,
                  lineHeight: 1.3,
                  textTransform: "none",
                  "&:hover": { borderColor: ORANGE, bgcolor: CREAM },
                }}
              >
                {label}
              </Button>
            ))}
          </Stack>

          {showDoubts && (
            <Stack
              direction="row"
              flexWrap="wrap"
              gap={0.75}
              aria-label="Perguntas frequentes"
              sx={{ px: 2, pt: 1, bgcolor: "#fff", flexShrink: 0 }}
            >
              {DOUBT_REPLIES.map(({ label, action }) => (
                <Button
                  key={label}
                  onClick={() => handleAction(action, label)}
                  size="small"
                  variant="outlined"
                  sx={{
                    borderRadius: "100px",
                    borderColor: ORANGE,
                    color: GREEN,
                    fontWeight: 600,
                    fontSize: 12,
                    px: 1.25,
                    py: 0.4,
                    minHeight: 30,
                    lineHeight: 1.3,
                    textTransform: "none",
                    "&:hover": { borderColor: GREEN, bgcolor: CREAM },
                  }}
                >
                  {label}
                </Button>
              ))}
            </Stack>
          )}

          <Stack
            direction="row"
            alignItems="center"
            gap={1}
            sx={{ p: 1.5, bgcolor: "#fff", flexShrink: 0 }}
          >
            <TextField
              inputRef={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleSend();
                if (event.key === "Escape") setOpen(false);
              }}
              placeholder="Escreva sua dúvida..."
              aria-label="Escreva sua dúvida"
              size="small"
              fullWidth
              sx={{
                "& .MuiOutlinedInput-root": { borderRadius: "100px" },
              }}
            />
            <IconButton
              onClick={handleSend}
              aria-label="Enviar mensagem"
              sx={{
                bgcolor: ORANGE,
                color: "#fff",
                "&:hover": { bgcolor: ORANGE_DARK },
              }}
            >
              <Send size={18} />
            </IconButton>
          </Stack>
        </Paper>
      )}

      <Button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Fechar dúvidas" : "Abrir dúvidas"}
        startIcon={<BotMessageSquare size={20} aria-hidden="true" />}
        sx={{
          position: "fixed",
          // Mesmo lado do botão flutuante "Fale comigo", empilhado logo
          // acima dele. No mobile os dois mantêm ícone + rótulo, com
          // altura confortável de toque e margem da borda direita para
          // ficarem inteiros dentro da tela (sem corte/espremimento).
          right: { xs: 20, sm: 22 },
          bottom: {
            xs: "calc(80px + env(safe-area-inset-bottom))",
            sm: 92,
          },
          minHeight: 52,
          bgcolor: ORANGE,
          color: "#fff",
          borderRadius: "100px",
          px: 2.25,
          py: 1.6,
          fontWeight: 700,
          fontFamily: SANS,
          textTransform: "none",
          boxShadow: "0 8px 25px rgba(23,63,53,.35)",
          zIndex: 30,
          transition: ".22s ease",
          "&:hover": {
            bgcolor: ORANGE_DARK,
            transform: "translateY(-4px) scale(1.03)",
          },
          "@media(max-width:850px)": {
            minWidth: 0,
            height: 52,
            px: 2,
            py: 0,
            fontSize: 14,
            whiteSpace: "nowrap",
            right: "38px"
          },
        }}
      >
        Dúvidas
      </Button>
    </Box>
  );
}
