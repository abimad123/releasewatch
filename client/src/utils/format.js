export const titleCase = (value = '') => value.replaceAll('_', ' ').replaceAll('.', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
export const dateTime = (value) => value ? new Date(value).toLocaleString() : '—';
export const idOf = (value) => typeof value === 'object' ? value?._id : value;
