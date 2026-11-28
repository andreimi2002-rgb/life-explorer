export function slugify(value) {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// PAD-US names are sometimes upper case or use "And"; keep official capitalisation otherwise.
export function cleanName(value) {
  const name = String(value || '').replace(/\s+/g, ' ').trim()
  return name.replace(/(?<=\S )And\b/g, 'and').replace(/(?<=\S )Of\b/g, 'of')
}
