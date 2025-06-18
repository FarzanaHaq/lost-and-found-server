const express = require("express");
const jwt = require("jsonwebtoken");
var cookieParser = require("cookie-parser");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();
const app = express();
const port = process.env.PORT || 3000;
var cors = require("cors");

app.use(
  cors()
);
app.use(express.json());
app.use(cookieParser());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.qqauk5y.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    await client.connect();

    const myDB = client.db("foundDB");
    const foundCollection = myDB.collection("found");
    const recoveredCollection = myDB.collection("recover");

    app.post("/jwt", async (req, res) => {
      const {email} = req.body;

      const token = jwt.sign(email, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "5d",
      });
      res.cookie("token", token, {
        httpOnly: true,
        secure: false,
      });
      res.send({ success: true });
    });
    app.get("/recent", async (req, res) => {
      const result = await foundCollection.find().toArray();
      res.send(result);
    });

    app.get("/allItems", async (req, res) => {
      const result = await foundCollection.find().toArray();
      res.send(result);
    });

    app.get("/search", async (req, res) => {
      const searchTerm = req.query.title;
      const query = {
        title: { $regex: searchTerm, $options: "i" }, 
      };
      const cursor = foundCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    });

    app.get("/myItems", async (req, res) => {
      const email = req.query.email;
      query = { email: email };
      const result = await foundCollection.find(query).toArray();
      res.send(result);
    });

    app.post("/addItems", async (req, res) => {
      const body = req.body;
      const result = await foundCollection.insertOne(body);
      res.send(result);
    });

    app.delete("/deleteItems/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await foundCollection.deleteOne(query);
      res.send(result);
    });

    app.get("/items/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await foundCollection.findOne(query);
      res.send(result);
    });

    app.post("/items", async (req, res) => {
      const body = req.body;
      const result = await recoveredCollection.insertOne(body);
      res.send(result);
    });

    app.put("/updateItems/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedGarden = req.body;
      const updatedDoc = {
        $set: updatedGarden,
      };

      const result = await foundCollection.updateOne(
        query,
        updatedDoc,
        options
      );
      res.send(result);
    });

    app.get("/allRecovered", async (req, res) => {
      const email = req.query.email;
      query = { email: email };
      const result = await recoveredCollection.find(query).toArray();
      res.send(result);
    });

    app.patch("/new/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const updatedGarden = req.body;
      const updateDocument = {
        $set: {
          status: "recovered",
        },
      };
      const result = await foundCollection.updateOne(filter, updateDocument);
      res.send(result);
    });

    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    //await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
