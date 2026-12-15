import { getCollection } from "./db";
import { DEFAULT_TICKET_SETTINGS } from "./pricing";



const SETTINGS_ID = "kayapalat_event_settings";

export async function getTicketSettings() {
  const collection = await getCollection("ticketSettings");

  await collection.updateOne(
    { _id: SETTINGS_ID },
    {
      $setOnInsert: {
        ...DEFAULT_TICKET_SETTINGS,
        activePhaseId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  return collection.findOne({ _id: SETTINGS_ID });
}

export async function updateTicketSettings(updates) {
  const collection = await getCollection("ticketSettings");

  await collection.updateOne(
    { _id: SETTINGS_ID },
    {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    }
  );

  return getTicketSettings();
}
