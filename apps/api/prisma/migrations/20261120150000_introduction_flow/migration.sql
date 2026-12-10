-- Introduction queue: Received (REQUESTED) > Under review (ASSIGNED) > Approved > Introduced > Closed.
ALTER TYPE "IntroductionStatus" ADD VALUE IF NOT EXISTS 'APPROVED';
ALTER TYPE "IntroductionStatus" ADD VALUE IF NOT EXISTS 'CLOSED';
