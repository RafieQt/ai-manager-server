const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const express = require('express');
const cors = require('cors');
const app = express();
require('dotenv').config()
// middleware
app.use(cors());
app.use(express.json());

const port = process.env.PORT || 5000;

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.f4bf0kb.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


app.get('/', async (req, res) => {
  res.send("Server is running")
})


async function run() {
  try {

    await client.connect();
    const db = client.db('ai_manager');

    const modelCollection = db.collection("models");
    const purchasesCollection = db.collection("purchases");

    app.post('/purchase', async (req, res) => {
      try {
        const purchase = req.body;

        if (!purchase?.modelId || !purchase?.purchasedBy) {
          return res.status(400).json({ success: false, message: "modelId and purchasedBy are required" });
        }

        await purchasesCollection.insertOne({ ...purchase, createdAt: new Date() });

        await modelCollection.updateOne(
          { _id: new ObjectId(purchase.modelId) },
          { $inc: { purchased: 1 } }
        );

        res.json({ success: true });
      } catch (error) {
        console.error("Purchase failed:", error);
        res.status(500).json({ success: false, message: "Failed to process purchase" });
      }
    });


    app.get("/purchases", async (req, res) => {
      try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ message: "Email required" });

        const purchases = await purchasesCollection.find({ purchasedBy: email }).toArray();
        res.json(purchases);
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to fetch purchases" });
      }
    });



    app.get('/models', async (req, res) => {
      try {
        const email = req.query.email;
        let query = {};

        if (email) {
          query = { createdBy: email };

        } else {
          // console.log("no email provided");
        }
        const cursor = modelCollection.find(query);
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
        res.status(500).send("server error");
      }
    });


    app.post('/models', async (req, res) => {
      try {
        const model = req.body;

        const result = await modelCollection.insertOne(model);

        res.status(201).json(result);
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to add model" });
      }
    })

    app.get('/models/:id', async (req, res) => {
      const id = req.params.id;

      const model = await modelCollection.findOne({ _id: new ObjectId(id) });
      if (!model) {
        return res.status(404).json({ error: "model not found." })
      }
      res.send(model);
    })

    app.delete('/models/:id', async (req, res) => {
      await modelCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.send({ success: true });
    });




    app.get('/latest-models', async (req, res) => {
      const cursor = modelCollection.find().sort({ createdAt: -1 }).limit(6);
      const result = await cursor.toArray();
      res.send(result);
    })


    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {


  }
}
run().catch(console.dir);


app.listen(port, () => {
  console.log(`users server started on port: ${port}`)
})

