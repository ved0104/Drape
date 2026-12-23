import { MongoClient, Binary } from "mongodb";

let client: MongoClient | undefined;
type Account = {
  _id: string;
  captionTimes: number[];
  editTimes: number[];
  jobs?: { id: string; remote: string; created: number }[];
};
type Entry = {
  _id: string;
  owner: string;
  created: number;
  data: Record<string, unknown>;
  photo?: Binary;
  caption?: string;
};
export function database() {
  client ??= new MongoClient(process.env.MONGODB_URI!, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 6000,
  });
  const db = client.db(process.env.MONGODB_DB || "drape");
  return {
    invites: db.collection<{ _id: string; owner: string; email: string }>(
      "invitations",
    ),
    accounts: db.collection<Account>("accounts"),
    records: db.collection<Entry>("records"),
  };
}
export async function account(_id: string) {
  return (await database().accounts.findOneAndUpdate(
    { _id },
    { $setOnInsert: { _id, captionTimes: [], editTimes: [] } },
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
