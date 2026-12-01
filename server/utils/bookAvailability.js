const publishedBookQuery = {
  isActive: true,
  approvalStatus: { $in: ['approved', null] },
  collectionStatus: { $in: ['received_at_admin', null] },
};

const isBookPublished = (book) => Boolean(
  book &&
  book.isActive &&
  (book.approvalStatus == null || book.approvalStatus === 'approved') &&
  (book.collectionStatus == null || book.collectionStatus === 'received_at_admin')
);

module.exports = { publishedBookQuery, isBookPublished };
