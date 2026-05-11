import ollama

client = ollama.Client(host='http://localhost:11434')
print('Querying Ollama host:', client)
try:
    models = client.list()
    print('Available models:')
    for m in models:
        print('-', m)
except Exception as e:
    import traceback
    print('Error listing models:')
    traceback.print_exc()
