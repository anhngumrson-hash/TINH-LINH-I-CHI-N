import { useEffect, useRef } from 'react';
import { audioEngine } from '../services/audioEngine';

export type GameControlAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'cancel'
  | 'ans_0'
  | 'ans_1'
  | 'ans_2'
  | 'ans_3'
  | 'item_q'
  | 'item_w'
  | 'item_e'
  | 'item_fifty'
  | 'item_time'
  | 'item_hint'
  | 'item_combo_shield'
  | 'item_double_score'
  | 'item_evolution_stone'
  | 'read_tts'
  | 'toggle_explain'
  | 'toggle_blackout'
  | 'toggle_passage_zoom'
  | 'toggle_transcript'
  | 'teacher_bonus_t1'
  | 'teacher_bonus_t2'
  | 'fullscreen'
  | 'mute';

interface UseGameControlsOptions {
  isBattleAnswerMode?: boolean;
  onAction: (action: GameControlAction) => void;
}

/**
 * Hệ thống điều khiển hợp nhất chuẩn Tivi Lớp Học:
 * - Bàn phím không dây & Bút trình chiếu (PageDown, B / . Màn che Tập Trung).
 * - 1/2/3/4 chọn đáp án A/B/C/D, E mở/đóng Giải thích cỡ đại, R phát lại Audio từ đầu / TTS.
 * - Tự động bỏ qua khi đang gõ trong input/textarea/select.
 */
export function useGameControls({ isBattleAnswerMode = false, onAction }: UseGameControlsOptions) {
  const callbackRef = useRef(onAction);
  const modeRef = useRef(isBattleAnswerMode);

  useEffect(() => {
    callbackRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    modeRef.current = isBattleAnswerMode;
  }, [isBattleAnswerMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      audioEngine.unlock();
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      const key = e.key.toLowerCase();

      if (key === 'f') {
        e.preventDefault();
        callbackRef.current('fullscreen');
        return;
      }
      if (key === 'm') {
        e.preventDefault();
        callbackRef.current('mute');
        return;
      }
      // B (không giữ Shift) hoặc dấu chấm (.) của bút trình chiếu Logitech -> Màn che Tập Trung
      if ((key === 'b' && !e.shiftKey) || e.key === '.') {
        e.preventDefault();
        callbackRef.current('toggle_blackout');
        return;
      }
      if (key === 'escape') {
        e.preventDefault();
        callbackRef.current('cancel');
        return;
      }
      if (key === 'enter' || key === ' ' || key === 'pagedown') {
        e.preventDefault();
        callbackRef.current('confirm');
        return;
      }
      if (key === 'arrowup') {
        e.preventDefault();
        callbackRef.current('up');
        return;
      }
      if (key === 'arrowdown') {
        e.preventDefault();
        callbackRef.current('down');
        return;
      }
      if (key === 'arrowleft') {
        e.preventDefault();
        callbackRef.current('left');
        return;
      }
      if (key === 'arrowright') {
        e.preventDefault();
        callbackRef.current('right');
        return;
      }

      if (modeRef.current) {
        if (key === 'f1') {
          e.preventDefault();
          callbackRef.current('teacher_bonus_t1');
          return;
        }
        if (key === 'f2') {
          e.preventDefault();
          callbackRef.current('teacher_bonus_t2');
          return;
        }
        if (key === 'tab') {
          e.preventDefault();
          callbackRef.current('toggle_passage_zoom');
          return;
        }
        if (key === 't') {
          e.preventDefault();
          callbackRef.current('toggle_transcript');
          return;
        }
        if (key === 'e') {
          e.preventDefault();
          callbackRef.current('toggle_explain');
          return;
        }
        if (key === 'r') {
          e.preventDefault();
          callbackRef.current('read_tts');
          return;
        }
        // Đáp án A/B/C/D: phím số 1, 2, 3, 4 (và A, Shift+B, C, D)
        if (key === '1' || key === 'a') {
          e.preventDefault();
          callbackRef.current('ans_0');
          return;
        }
        if (key === '2' || (key === 'b' && e.shiftKey)) {
          e.preventDefault();
          callbackRef.current('ans_1');
          return;
        }
        if (key === '3' || key === 'c') {
          e.preventDefault();
          callbackRef.current('ans_2');
          return;
        }
        if (key === '4' || key === 'd') {
          e.preventDefault();
          callbackRef.current('ans_3');
          return;
        }
        // Thanh vật phẩm & trợ giúp
        if (key === 'q') {
          e.preventDefault();
          callbackRef.current('item_q');
          return;
        }
        if (key === 'w') {
          e.preventDefault();
          callbackRef.current('item_w');
          return;
        }
        if (key === 'o') {
          e.preventDefault();
          callbackRef.current('item_e');
          return;
        }
        if (key === 'z') {
          e.preventDefault();
          callbackRef.current('item_fifty');
          return;
        }
        if (key === 'x') {
          e.preventDefault();
          callbackRef.current('item_time');
          return;
        }
        if (key === 'g') {
          e.preventDefault();
          callbackRef.current('item_hint');
          return;
        }
        if (key === 'v') {
          e.preventDefault();
          callbackRef.current('item_combo_shield');
          return;
        }
        if (key === 'n') {
          e.preventDefault();
          callbackRef.current('item_double_score');
          return;
        }
        if (key === 'u') {
          e.preventDefault();
          callbackRef.current('item_evolution_stone');
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Gamepad API Polling Loop
  useEffect(() => {
    let rafId = 0;
    const prevButtons = new Map<number, boolean>();
    let lastAxisTime = 0;

    const poll = (time: number) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads.find((p) => p && p.connected);

      if (pad) {
        const triggerButton = (idx: number, action: GameControlAction) => {
          const pressed = Boolean(pad.buttons[idx]?.pressed);
          const wasPressed = prevButtons.get(idx) ?? false;
          if (pressed && !wasPressed) {
            audioEngine.unlock();
            callbackRef.current(action);
          }
          prevButtons.set(idx, pressed);
        };

        triggerButton(12, 'up');
        triggerButton(13, 'down');
        triggerButton(14, 'left');
        triggerButton(15, 'right');

        if (modeRef.current) {
          triggerButton(0, 'ans_0');
          triggerButton(1, 'ans_1');
          triggerButton(2, 'ans_2');
          triggerButton(3, 'ans_3');
          triggerButton(4, 'item_q');
          triggerButton(5, 'item_w');
          triggerButton(6, 'item_e');
          triggerButton(7, 'read_tts'); // RT đọc phát âm trên tay cầm
          triggerButton(9, 'cancel');
        } else {
          triggerButton(0, 'confirm');
          triggerButton(1, 'cancel');
          triggerButton(9, 'confirm');
        }

        if (time - lastAxisTime > 240) {
          const axX = pad.axes[0] ?? 0;
          const axY = pad.axes[1] ?? 0;
          if (axY < -0.6) {
            lastAxisTime = time;
            callbackRef.current('up');
          } else if (axY > 0.6) {
            lastAxisTime = time;
            callbackRef.current('down');
          } else if (axX < -0.6) {
            lastAxisTime = time;
            callbackRef.current('left');
          } else if (axX > 0.6) {
            lastAxisTime = time;
            callbackRef.current('right');
          }
        }
      }

      rafId = window.requestAnimationFrame(poll);
    };

    rafId = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(rafId);
  }, []);
}
