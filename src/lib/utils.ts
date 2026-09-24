import { createCn } from "cn/config"

/** Skala tipografi iOS yang didefinisikan di globals.css. */
const IOS_TEXT_SIZES = [
  "large-title",
  "title-1",
  "title-2",
  "title-3",
  "body",
  "callout",
  "subhead",
  "footnote",
  "caption-1",
  "caption-2",
]

// Beri tahu cn bahwa `text-body` dkk. adalah ukuran font, bukan warna,
// supaya tidak saling menimpa dengan `text-foreground` dsb.
export const cn = createCn({
  extend: { classGroups: { "font-size": [{ text: IOS_TEXT_SIZES }] } },
})
