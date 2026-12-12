import type { SuggestedPromptCategory } from '../../types/chat';

export const SUGGESTED_PROMPT_CATEGORIES: SuggestedPromptCategory[] = [
  {
    id: 'symptoms',
    title: 'Understanding Symptoms',
    description: 'Explore common causes and warning signs to watch for.',
    prompt:
      'What are common causes of a persistent dry cough, and when should someone see a doctor?',
    iconName: 'stethoscope',
  },
  {
    id: 'medicines',
    title: 'Medicine Information',
    description: 'Learn general uses, precautions, and safe medicine habits.',
    prompt:
      'What is the difference between acetaminophen (paracetamol) and ibuprofen, and what general precautions apply?',
    iconName: 'pill',
  },
  {
    id: 'nutrition',
    title: 'Nutrition & Wellness',
    description: 'Balanced diets, vitamins, minerals, and healthy daily habits.',
    prompt:
      'Why is vitamin D important for health, and what are safe dietary and lifestyle sources?',
    iconName: 'apple',
  },
  {
    id: 'first-aid',
    title: 'First Aid Guidance',
    description: 'Practical, safe first aid steps for everyday minor injuries.',
    prompt:
      'What are proper first aid steps for a minor kitchen burn, and what should be avoided?',
    iconName: 'heart-pulse',
  },
  {
    id: 'conditions',
    title: 'Diseases & Conditions',
    description: 'Clear explanations of common medical terms and conditions.',
    prompt:
      'Can you explain what hypertension (high blood pressure) is and how lifestyle supports healthy levels?',
    iconName: 'shield-alert',
  },
  {
    id: 'anatomy',
    title: 'Human Anatomy',
    description: 'Understand how organs and body systems work together.',
    prompt:
      'How do the lungs and heart work together to deliver oxygen throughout the body?',
    iconName: 'brain',
  },
];

export function generateConversationTitle(firstPrompt: string): string {
  const normalized = firstPrompt.replace(/\s+/g, ' ').trim();
  if (!normalized) return 'New Consultation';
  const stripped = normalized.replace(/[?!.]+$/, '');
  const maxLength = 46;
  if (stripped.length <= maxLength) {
    return stripped;
  }
  const truncated = stripped.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  const cleanCut = lastSpace > 20 ? truncated.slice(0, lastSpace) : truncated;
  return `${cleanCut}...`;
}
