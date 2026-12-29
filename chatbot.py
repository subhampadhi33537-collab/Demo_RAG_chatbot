from langchain_groq import ChatGroq
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from document_management import get_vector_store
from config import setting

groq_api_key=setting.groq_api_key
hf_api_key=setting.hf_api_key

llm=ChatGroq(
    model="openai/gpt-oss-120b",
    api_key=groq_api_key
)


parser=StrOutputParser()

def ask_question(question:str):
    prompt=PromptTemplate(
    template="""you are a helpful assistant
    answer only from the provided transcript context.
    if the context is insufficient, just say i am sorry, i dont know.
    {context}

    Question:{question}
    """,
    input_variables=["context","question"]
    )

    retriever = get_vector_store().as_retriever(
        search_type="similarity",
        search_kwargs={"k": 4}
    )
    retrieved_docs = retriever.invoke(question)

    chain=prompt | llm | parser

    response=chain.invoke({"context":retrieved_docs,"question":question})

    return response



    

