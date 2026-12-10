import pandas as pd

books = pd.read_csv("data/books.csv")
ratings = pd.read_csv("data/ratings.csv")

print(len(books), "books")
print(len(ratings), "ratings")
