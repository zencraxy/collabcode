/**
 * Transforms a single operation A against another operation B, assuming B was applied first.
 * Returns a new operation A' that yields the same document state as applying B then A'.
 * 
 * Operations are structured as:
 * { offset: number, deleteLength: number, insertText: string }
 * 
 * @param {object} opA - The operation to transform
 * @param {object} opB - The operation already applied
 * @param {string} userIdA - ID of the user who generated opA
 * @param {string} userIdB - ID of the user who generated opB
 * @returns {object} The transformed operation A'
 */
function transformOp(opA, opB, userIdA, userIdB) {
  let oA = opA.offset;
  let dA = opA.deleteLength;
  let iA = opA.insertText || '';

  let oB = opB.offset;
  let dB = opB.deleteLength;
  let iB = opB.insertText || '';

  let oA_prime = oA;
  let dA_prime = dA;
  let iA_prime = iA;

  // Case 1: B is an insertion
  if (iB.length > 0) {
    if (oB < oA) {
      oA_prime += iB.length;
    } else if (oB === oA) {
      if (iA.length > 0) {
        // Both A and B are inserting at the same position. Tie break based on userId.
        if (userIdA > userIdB) {
          oA_prime += iB.length;
        }
      } else {
        // A is deleting and B is inserting at the deletion offset. 
        // We shift the deletion offset past the inserted text.
        oA_prime += iB.length;
      }
    }
  }

  // Case 2: B is a deletion
  if (dB > 0) {
    if (oB + dB <= oA) {
      // B deleted entirely before A
      oA_prime -= dB;
    } else if (oB >= oA + dA) {
      // B deleted entirely after A
      // No offset change, no deleteLength change
    } else {
      // Overlap cases
      const startA = oA;
      const endA = oA + dA;
      const startB = oB;
      const endB = oB + dB;

      // Calculate overlap length
      const overlapStart = Math.max(startA, startB);
      const overlapEnd = Math.min(endA, endB);
      const overlapLen = Math.max(0, overlapEnd - overlapStart);

      // Reduce deletion size of A by the characters B already deleted
      dA_prime -= overlapLen;

      // Adjust offset of A
      if (oB < oA) {
        // B started deleting before A's offset, so A's offset shifts back to B's start
        oA_prime = oB;
      }
    }
  }

  return {
    offset: Math.max(0, oA_prime),
    deleteLength: Math.max(0, dA_prime),
    insertText: iA_prime
  };
}

/**
 * Transforms an array of operations A against a list of operations B.
 * 
 * @param {Array<object>} opsA - Operations list A
 * @param {Array<object>} opsB - Operations list B
 * @param {string} userIdA - ID of sender A
 * @param {string} userIdB - ID of sender B
 * @returns {Array<object>} Transformed operations list A'
 */
function transformList(opsA, opsB, userIdA, userIdB) {
  let currentOpsA = [...opsA];
  
  for (const opB of opsB) {
    const nextOpsA = [];
    for (const opA of currentOpsA) {
      nextOpsA.push(transformOp(opA, opB, userIdA, userIdB));
    }
    currentOpsA = nextOpsA;
  }
  
  return currentOpsA;
}

/**
 * Applies an operation to a raw document string and returns the modified string.
 * Used on the server to maintain the master document state.
 * 
 * @param {string} doc - Current document text
 * @param {object} op - Operation to apply
 * @returns {string} The updated document text
 */
function applyOp(doc, op) {
  const { offset, deleteLength, insertText = '' } = op;
  const prefix = doc.substring(0, offset);
  const suffix = doc.substring(offset + deleteLength);
  return prefix + insertText + suffix;
}

module.exports = {
  transformOp,
  transformList,
  applyOp
};
