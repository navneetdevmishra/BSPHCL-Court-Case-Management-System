import mongoose from 'mongoose';
import Case from '../models/Case.js';
import Lawyer from '../models/Lawyer.js';

/**
 * Recalculate activeCasesCount (Pending or Stayed cases) for the provided lawyer IDs.
 */
export async function syncLawyerActiveCases(lawyerIds = []) {
  const uniqueIds = [
    ...new Set(
      lawyerIds
        .filter(Boolean)
        .map((id) => id.toString())
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
    ),
  ];

  await Promise.all(
    uniqueIds.map(async (lawyerId) => {
      const count = await Case.countDocuments({
        lawyerId,
        status: { $ne: 'Disposed' },
      });
      await Lawyer.findByIdAndUpdate(lawyerId, { activeCasesCount: count });
    })
  );
}

/**
 * Recalculate activeCasesCount for all lawyers in the collection.
 */
export async function syncAllLawyerActiveCases() {
  const lawyers = await Lawyer.find({}, '_id').lean();
  await syncLawyerActiveCases(lawyers.map((l) => l._id));
}
