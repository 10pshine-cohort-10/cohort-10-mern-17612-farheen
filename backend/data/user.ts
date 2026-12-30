import {db} from "../models/index.ts";
import type {user_data} from "../types/index.ts";

export const find_by_email = async(email: string) => db.User.findOne({email}).select("+password");
export const find_by_id = async(id: string) => db.User.findById(id);
export const save_user = async(data: user_data) => db.User.create(data);
export const bump_ver = async(id: string) => db.User.updateOne({_id: id}, {$inc: {ver: 1}});
export const set_labels = async(id: string, labels: string[]) => db.User.findByIdAndUpdate(id, {$set: {labels}}, {returnDocument: "after", runValidators: true, timestamps: false});
