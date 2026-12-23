export const colors = {
  ink: '#163329',
  inkSoft: '#29473B',
  forest: '#1D4937',
  forestDeep: '#123528',
  leaf: '#78916F',
  leafPale: '#E8EFE5',
  cream: '#F4F1E8',
  paper: '#FFFEFB',
  sand: '#EAE4D8',
  gold: '#B9824A',
  goldPale: '#F5EBDD',
  text: '#25352D',
  muted: '#748078',
  line: '#E3E6DE',
  danger: '#B85043',
  dangerPale: '#F9EAE7',
  success: '#2E7550',
  successPale: '#E8F3EB',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 36,
};

export const radius = {
  sm: 11,
  md: 17,
  lg: 23,
  pill: 999,
};

export const formatLkr = (amount: number): string => {
  const value = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `LKR ${value}`;
};
