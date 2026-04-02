import { createActionGroup, emptyProps, props } from '@ngrx/store';
import type {
  CheckInteractionResponse,
} from '@med-rag/shared-api-interfaces';

export const InteractionActions = createActionGroup({
  source: 'Interaction',
  events: {
    'Add Drug': props<{ name: string }>(),
    'Remove Drug': props<{ index: number }>(),
    'Clear Drugs': emptyProps(),
    'Check': props<{ drugs: string[] }>(),
    'Check Success': props<{ result: CheckInteractionResponse }>(),
    'Check Failure': props<{ error: string }>(),
    'Clear Result': emptyProps(),
    'Reset': emptyProps(),
  },
});
