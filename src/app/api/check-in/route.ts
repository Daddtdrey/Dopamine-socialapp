import { NextResponse } from 'next/server';

// We import the 'adminDb' (value) and 'AdminTimestamp' (value)
import { adminDb, AdminTimestamp as AdminTimestampValue } from '../../../../lib/firebase-Admin'; 

// We import the 'Timestamp' *type* directly from the admin SDK
import type { Timestamp } from 'firebase-admin/firestore';


// --- DATE HELPER FUNCTIONS (Production Ready) ---

/**
 * Checks if a given date (from Firestore) is the same day as today.
 */
function isSameDay(firestoreTimestamp: Timestamp): boolean {
  if (!firestoreTimestamp) return false;
  const date = firestoreTimestamp.toDate();
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

/**
 * Checks if a given date (from Firestore) was yesterday.
 */
function isYesterday(firestoreTimestamp: Timestamp): boolean {
  if (!firestoreTimestamp) return false;
  const date = firestoreTimestamp.toDate();
  const yesterday = new Date();
  // This is the correct production logic
  yesterday.setDate(yesterday.getDate() - 1); 
  return (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  );
}
// --- END OF HELPER FUNCTIONS ---


export async function POST(request: Request) {
  const { fid, habit } = await request.json();

  if (!fid || !habit) {
    return NextResponse.json(
      { message: 'Missing fid or habit' }, 
      { status: 400 }
    );
  }

  try {
    // We'll map a habit to a specific badge ID from our contract
    const BADGE_MILESTONES: { [key: string]: { id: number, streak: number } } = {
      'gym': { id: 1, streak: 2 }, // Gym badge (ID 1) triggers at a 2-day streak
      'study': { id: 2, streak: 3 }  // Study badge (ID 2) triggers at a 3-day streak
    };
    
    const milestone = BADGE_MILESTONES[habit];
    
    const streakDocRef = adminDb.collection('streaks').doc(`user_${fid}`);
    const docSnap = await streakDocRef.get();
    
    let currentStreak = 0;
    const today = new Date();

    if (docSnap.exists) {
      const data = docSnap.data();
      if (data) {
        const habitData = data[habit];

        if (habitData && habitData.lastCheckIn) {
          const lastCheckInDate = habitData.lastCheckIn; 

          if (isSameDay(lastCheckInDate)) {
            return NextResponse.json(
              { message: 'You already checked in today!' }, 
              { status: 400 }
            );
          } else if (isYesterday(lastCheckInDate)) {
            currentStreak = (habitData.streak || 0) + 1;
          } else {
            currentStreak = 1; // Reset streak
          }
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
    } else {
      currentStreak = 1;
    }

    // Save the new streak data
    const newData = {
      [habit]: {
        lastCheckIn: AdminTimestampValue.fromDate(today), // Use the Admin Timestamp
        streak: currentStreak
      }
    };
    await streakDocRef.set(newData, { merge: true });

    // Check if the new streak matches our milestone
    if (milestone && currentStreak === milestone.streak) {
      // SUCCESS! User hit the milestone.
      return NextResponse.json(
        { 
          message: `Streak: ${currentStreak}! You've earned a badge!`, 
          streak: currentStreak,
          eligibleToMint: milestone.id 
        }, 
        { status: 200 }
      );
    }

    // Standard success message if no milestone was hit
    return NextResponse.json(
      { message: 'Check-in successful', streak: currentStreak }, 
      { status: 200 }
    );

  } catch (error: any) {
    console.error("Error in check-in API: ", error);
    return NextResponse.json(
      { message: `Internal Server Error: ${error.message}` }, 
      { status: 500 }
    );
  }
}