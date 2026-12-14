import { fireEvent, render, screen } from "@testing-library/react";
import ChatBot from "@/components/ChatBot";

describe("ChatBot", () => {
  it("abre com a saudação e os botões iniciais", () => {
    render(<ChatBot />);
    fireEvent.click(screen.getByLabelText("Abrir dúvidas"));

    expect(
      screen.getByText(/assistente virtual da Poliana/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Agendar consulta" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Valores e convênios" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Como funciona" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Falar no WhatsApp" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Dúvidas" }),
    ).toBeInTheDocument();
  });

  it("botão flutuante Dúvidas abre nas perguntas frequentes", () => {
    render(<ChatBot />);
    fireEvent.click(screen.getByLabelText("Abrir dúvidas"));

    expect(screen.getByText(/pergunta frequente/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Quanto custa a consulta?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Atende online?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Onde fica o consultório?" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Quanto custa a consulta?" }),
    );
    expect(screen.getByText(/primeira consulta é R\$ 220/i)).toBeInTheDocument();
    // As perguntas frequentes recolhem para a resposta ficar visível
    // por completo na área de mensagens.
    expect(
      screen.queryByRole("button", { name: "Quanto custa a consulta?" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dúvidas" }));
    expect(
      screen.getByRole("button", { name: "Quanto custa a consulta?" }),
    ).toBeInTheDocument();
  });

  it("responde como funciona com o conteúdo do site", () => {
    render(<ChatBot />);
    fireEvent.click(screen.getByLabelText("Abrir dúvidas"));
    fireEvent.click(screen.getByRole("button", { name: "Como funciona" }));

    expect(screen.getByText(/avaliação completa/i)).toBeInTheDocument();
  });

  it("responde valores de referência de mercado e duração", () => {
    render(<ChatBot />);
    fireEvent.click(screen.getByLabelText("Abrir dúvidas"));
    fireEvent.click(screen.getByRole("button", { name: "Valores e convênios" }));

    expect(screen.getByText(/primeira consulta é R\$ 220/i)).toBeInTheDocument();
    expect(screen.getByText(/retorno, R\$ 130, em até 30 dias/i)).toBeInTheDocument();
    expect(screen.getByText(/particular, com recibo/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Como funciona" }));
    expect(screen.getByText(/dura cerca de 60 minutos/i)).toBeInTheDocument();
  });

  it("não dá orientação nutricional individual e encaminha ao WhatsApp", () => {
    const openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
    render(<ChatBot />);
    fireEvent.click(screen.getByLabelText("Abrir dúvidas"));

    fireEvent.change(screen.getByLabelText("Escreva sua dúvida"), {
      target: { value: "Posso comer carboidrato à noite?" },
    });
    fireEvent.click(screen.getByLabelText("Enviar mensagem"));

    expect(
      screen.getByText(/depende da sua avaliação individual/i),
    ).toBeInTheDocument();
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining("https://wa.me/5571996553137"),
      "_blank",
      "noopener,noreferrer",
    );
    openSpy.mockRestore();
  });

  it("coleta só nome e WhatsApp, com consentimento, para agendar", () => {
    const openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
    render(<ChatBot />);
    fireEvent.click(screen.getByLabelText("Abrir dúvidas"));
    fireEvent.click(screen.getByRole("button", { name: "Agendar consulta" }));

    const submit = screen.getByRole("button", {
      name: "Enviar pelo WhatsApp",
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Seu nome"), {
      target: { value: "Maria" },
    });
    fireEvent.change(screen.getByLabelText("Seu WhatsApp (com DDD)"), {
      target: { value: "71999998888" },
    });
    fireEvent.click(screen.getByRole("checkbox"));

    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining("https://wa.me/5571996553137?text="),
      "_blank",
      "noopener,noreferrer",
    );
    openSpy.mockRestore();
  });
});
