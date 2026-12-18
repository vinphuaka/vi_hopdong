import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  ShieldCheck,
  Sparkles,
  Quote,
  X,
  Bookmark,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { contractApi, extractApiError } from '../services/api';

function renderFormattedText(text) {
  if (!text) return null;
  // Hiển thị an toàn các đoạn **in đậm** trong React (không dùng dangerouslySetInnerHTML / chống XSS)
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={idx} className="font-semibold text-[#0F172A]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

export function ChatBox({
  analysis,
  messages,
  selectedQuote,
  onClearSelectedQuote,
  onMessagesUpdate,
  onClickCitation,
}) {
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [suggested, setSuggested] = useState(analysis?.suggested_questions || []);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setSuggested(analysis?.suggested_questions || []);
  }, [analysis?.analysis_id, analysis?.suggested_questions]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages?.length, sending]);

  useEffect(() => {
    if (selectedQuote) {
      inputRef.current?.focus();
    }
  }, [selectedQuote]);

  const sendMessage = async (customQuestion) => {
    const text = (customQuestion ?? question).trim();
    if (!text || sending) return;
    setError('');
    setSending(true);

    const quoteToSend = selectedQuote || null;
    const optimisticUser = {
      id: `temp-${Date.now()}`,
      role: 'user',
      selected_quote: quoteToSend,
      content: text,
      citations: [],
      created_at: new Date().toISOString(),
    };

    const nextMessages = [...messages, optimisticUser];
    onMessagesUpdate(nextMessages);
    setQuestion('');
    if (quoteToSend) onClearSelectedQuote();

    try {
      const res = await contractApi.chat(analysis.analysis_id, {
        question: text,
        selectedQuote: quoteToSend,
      });
      const assistantMsg = {
        id: res.message_id,
        role: 'assistant',
        selected_quote: null,
        content: res.answer,
        citations: res.citations || [],
        pii_masked: res.pii_masked,
        created_at: res.created_at,
      };
      onMessagesUpdate([...nextMessages, assistantMsg]);
      if (res.suggested_questions?.length) {
        setSuggested(res.suggested_questions);
      }
    } catch (err) {
      setError(extractApiError(err, 'Không thể gửi câu hỏi tới trợ lý AI.'));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="flex h-full min-h-[460px] flex-col">
      {/* Trạng thái bảo mật tối giản */}
      <div className="mb-2.5 flex items-center justify-between text-[11px] text-[#047857]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ShieldCheck className="h-3.5 w-3.5 text-[#059669] shrink-0" aria-hidden="true" />
          <span>PII đã ẩn danh</span>
        </span>
      </div>

      {/* Luồng tin nhắn hội thoại */}
      <div className="legal-scroll flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#FF751F]" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-[#475569]">
              Đặt câu hỏi hoặc bôi đen đoạn văn bản ở cột trái để hỏi AI
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isUser
                      ? 'bg-[#0F172A] text-white'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B]'
                  }`}
                >
                  {msg.selected_quote ? (
                    <div
                      className={`mb-2 rounded-md border px-2.5 py-1.5 font-serif text-[11px] italic ${
                        isUser
                          ? 'border-white/20 bg-white/10 text-[#E2E8F0]'
                          : 'border-[#CBD5E1] bg-white text-[#475569]'
                      }`}
                    >
                      <span className="not-italic font-sans text-[10px] font-semibold uppercase tracking-wide opacity-80 block mb-0.5">
                        Đoạn đã bôi đen:
                      </span>
                      “{msg.selected_quote}”
                    </div>
                  ) : null}

                  <div className="whitespace-pre-line">
                    {isUser ? msg.content : renderFormattedText(msg.content)}
                  </div>

                  {/* Thẻ trích dẫn có thể bấm (TC-07) */}
                  {!isUser && msg.citations?.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-2">
                      {msg.citations.map((cit, i) => (
                        <button
                          key={`${msg.id}-cit-${i}`}
                          type="button"
                          onClick={() => onClickCitation(cit)}
                          title="Bấm để cuộn tới đúng điều khoản ở cột trái"
                          className="inline-flex items-center gap-1 rounded-md border border-[#BAE6FD] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0369A1] transition-colors hover:bg-[#E0F2FE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]"
                        >
                          <Bookmark className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                          <span className="max-w-[220px] truncate">{cit}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        )}

        {sending ? (
          <div className="flex justify-start" role="status" aria-live="polite">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#475569]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0369A1]" aria-hidden="true" />
              <span>Đang ẩn danh PII, truy xuất Luật VN &amp; tổng hợp câu trả lời…</span>
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {/* Các câu hỏi gợi ý nhanh */}
      {suggested?.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {suggested.slice(0, 3).map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(q)}
              className="rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-left text-[11px] font-medium text-[#334155] transition-colors hover:border-[#0369A1] hover:bg-[#F0F9FF] hover:text-[#0369A1] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      ) : null}

      {/* Thẻ ngữ cảnh đoạn trích dẫn đang chọn */}
      {selectedQuote ? (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] p-2.5 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0369A1]" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-[#0369A1]">
                Đang hỏi về đoạn bôi đen:
              </span>
              <p className="line-clamp-2 font-serif italic text-[#0F172A]">“{selectedQuote}”</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearSelectedQuote}
            aria-label="Bỏ chọn đoạn văn bản"
            className="rounded p-1 text-[#64748B] hover:bg-white hover:text-[#0F172A]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#B91C1C]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Khung soạn câu hỏi */}
      <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2 border-t border-[#E2E8F0] pt-3">
        <label htmlFor="contract-chat-input" className="sr-only">
          Nhập câu hỏi về hợp đồng
        </label>
        <input
          ref={inputRef}
          id="contract-chat-input"
          type="text"
          autoComplete="off"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            selectedQuote
              ? 'Nhập câu hỏi cho đoạn vừa bôi đen (VD: Đoạn này bất lợi thế nào?)…'
              : 'Hỏi về phạt vi phạm, thanh toán, rủi ro giao nhận…'
          }
          className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#0369A1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]/25"
        />
        <button
          type="submit"
          disabled={sending || !question.trim()}
          aria-label="Gửi câu hỏi"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0369A1] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#075985] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Gửi</span>
        </button>
      </form>
    </div>
  );
}
