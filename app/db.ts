import { MongoClient, Binary } from "mongodb";
import { plan } from "./plan";

let client: MongoClient | undefined;
type Account = {
  _id: string;
  credits: number;
  requested?: boolean;
  reservations: string[];
  orders: { id: string; amount: number; units: number; paid: boolean }[];
};
type Entry = {
  _id: string;
  owner: string;
  created: number;
  data: Record<string, unknown>;
  photo?: Binary;
};
export function database() {
  client ??= new MongoClient(process.env.MONGODB_URI!, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 6000,
  });
  const db = client.db(process.env.MONGODB_DB || "drape");
  return {
    accounts: db.collection<Account>("accounts"),
    records: db.collection<Entry>("records"),
  };
}
export async function account(_id: string) {
  return (await database().accounts.findOneAndUpdate(
    { _id },
    { $setOnInsert: { credits: plan.trial, reservations: [], orders: [] } },
    { upsert: true, returnDocument: "after" },
  ))!;
}
export async function photo(owner: string, _id: string) {
  return (
    await database().records.findOne(
      { _id, owner },
      { projection: { photo: 1 } },
    )
  )?.photo?.buffer;
}
