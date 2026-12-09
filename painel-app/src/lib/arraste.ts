import { KeyboardSensor, PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom'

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
