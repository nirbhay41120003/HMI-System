import ollama, inspect
print('ollama module attrs:', [a for a in dir(ollama) if not a.startswith('_')])
print('\n')
if hasattr(ollama, 'Ollama'):
    print('Ollama class signature:', inspect.signature(ollama.Ollama))
if hasattr(ollama, 'Client'):
    print('Client signature:', inspect.signature(ollama.Client))
if hasattr(ollama, 'generate'):
    print('generate signature:', inspect.signature(ollama.generate))
