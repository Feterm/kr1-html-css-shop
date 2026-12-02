const ratingFormat = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function averageReviewRating(entries) {
  return entries.length ? entries.reduce((sum, entry) => sum + entry.stars, 0) / entries.length : null;
}

export function formatReviewRating(rating) {
  return rating === null ? 'Без оценок' : ratingFormat.format(rating);
}

export function reviewTimestamp(review) {
  // Older browser-stored reviews used their publication timestamp as the ID.
  return review.publishedAt ?? (review.id > 0 ? review.id : 0);
}
