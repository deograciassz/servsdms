from flask import Flask, render_template

app = Flask(__name__, template_folder="servi", static_folder="static")

@app.route("/")
def inicio():
    return render_template("inte.html")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5500)

#testando pyrhonkkk