import { KeyboardSensor, PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom'

/**
 * Para listas com alça de arrastar. Na alça o dedo não rola a página, então dá para
 * começar na hora, sem segurar.
 */
export const SENSORES_ALCA = [
  PointerSensor.configure({
    activationConstraints: () => [new PointerActivationConstraints.Distance({ value: 4 })],
  }),
  KeyboardSensor.configure({
    keyboardCodes: {
      start: ['Space', 'Enter'],
      cancel: ['Escape'],
      end: ['Space', 'Enter', 'Tab'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
    },
  }),
]

export const SENSORES = [
  PointerSensor.configure({
    activationConstraints: (evento) =>
      evento.pointerType === 'touch'
        ? // No celular é preciso segurar, senão o arraste rouba a rolagem.
          [new PointerActivationConstraints.Delay({ value: 250, tolerance: 6 })]
        : // No computador basta puxar. Um clique simples continua abrindo o projeto.
          [new PointerActivationConstraints.Distance({ value: 6 })],
  }),
  KeyboardSensor.configure({
    // Enter fica livre para abrir o projeto.
    keyboardCodes: {
      start: ['Space'],
      cancel: ['Escape'],
      end: ['Space', 'Enter', 'Tab'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
    },
  }),
]
