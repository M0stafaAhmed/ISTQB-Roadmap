import {assessmentEvidence,evidenceScore,lessonIds,roadmapIds,load} from './persistence';
import {certificateStatus} from './certificate-policy.mjs';
export function currentCertificateStatus(){return certificateStatus(load(),{lessonIds,roadmapIds,scoreEvidence:evidenceScore,extractEvidence:assessmentEvidence})}
