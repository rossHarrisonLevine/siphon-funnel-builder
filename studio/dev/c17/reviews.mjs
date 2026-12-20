/**
 * A store integration supplies a provider with getProductReviews(productId).
 * The provider resolves to {reviews: [{id, author, body, rating}], average, count}.
 * Use a store-scoped authenticated integration. A missing provider stays unavailable.
 */
export function reviewSource(provider) {
  return Object.freeze({
    async forProduct(productId) {
      if (!provider || !productId) return {status: 'unavailable'};
      const response = await provider.getProductReviews(productId);
      if (!response || !Array.isArray(response.reviews) || !Number.isInteger(response.count)) {
        throw Error('The review provider returned an invalid response.');
      }
      return {...response, status: 'available'};
    },
  });
}
