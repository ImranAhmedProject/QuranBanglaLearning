"use client";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./client";

export const submitForm = (name: "newsletter" | "contactMessages", data: Record<string, string>) =>
  addDoc(collection(db(), name), { ...data, createdAt: serverTimestamp() });
