-- CreateTable
CREATE TABLE "FontInfo" (
    "id" TEXT NOT NULL,
    "family" TEXT NOT NULL,
    "subsets" TEXT[],
    "weights" INTEGER[],
    "styles" TEXT[],
    "defSubset" TEXT NOT NULL,
    "variable" BOOLEAN NOT NULL,
    "lastModified" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "type" TEXT NOT NULL,

    CONSTRAINT "FontInfo_pkey" PRIMARY KEY ("id")
);
