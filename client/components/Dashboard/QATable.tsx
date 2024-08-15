import React, { useState } from "react";
import { FaTrashAlt, FaEdit } from "react-icons/fa";

const initialQuestions = [
  {
    id: 1,
    question: "山上溫差大，該如何穿衣？",
    answer:
      "山上溫差很大，建議洋蔥式穿法： 底層-吸濕排汗層，中層-保暖層，外層-防風防水層， 在多變的高山氣象和高強度的行走下，利用洋蔥式穿法來調節體溫，在山上最重要的就是不能讓自己失溫，因此要隨時注意保暖。",
  },
];

export default function QAManagement() {
  const [questions, setQuestions] = useState(initialQuestions);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [newQuestion, setNewQuestion] = useState({ question: "", answer: "" });

  const handleAddQuestion = () => {
    if (newQuestion.question && newQuestion.answer) {
      setQuestions([
        ...questions,
        { ...newQuestion, id: questions.length + 1 },
      ]);
      setNewQuestion({ question: "", answer: "" });
    }
  };

  const handleEditQuestion = (id) => {
    const questionToEdit = questions.find((q) => q.id === id);
    setEditingQuestion(questionToEdit);
  };

  const handleUpdateQuestion = () => {
    setQuestions(
      questions.map((q) => (q.id === editingQuestion.id ? editingQuestion : q))
    );
    setEditingQuestion(null);
  };

  const handleDeleteQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  return (
    <div className="w-full pl-[12rem]">
      <section className="sm:p-5 antialiased">
        <div>
          <p className="px-4 text-xl">問答管理</p>
          <div className="bg-white relative shadow-md sm:rounded-lg overflow-hidden">
            <div className="p-4">
              <div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-4">
                <input
                  type="text"
                  className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2"
                  placeholder="問題"
                  value={
                    editingQuestion
                      ? editingQuestion.question
                      : newQuestion.question
                  }
                  onChange={(e) =>
                    editingQuestion
                      ? setEditingQuestion({
                          ...editingQuestion,
                          question: e.target.value,
                        })
                      : setNewQuestion({
                          ...newQuestion,
                          question: e.target.value,
                        })
                  }
                />
                <input
                  type="text"
                  className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2"
                  placeholder="回答"
                  value={
                    editingQuestion
                      ? editingQuestion.answer
                      : newQuestion.answer
                  }
                  onChange={(e) =>
                    editingQuestion
                      ? setEditingQuestion({
                          ...editingQuestion,
                          answer: e.target.value,
                        })
                      : setNewQuestion({
                          ...newQuestion,
                          answer: e.target.value,
                        })
                  }
                />
                {editingQuestion ? (
                  <button
                    onClick={handleUpdateQuestion}
                    className="text-white bg-indigo-500 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-300 font-medium rounded-lg text-sm px-4 py-2"
                  >
                    更新
                  </button>
                ) : (
                  <button
                    onClick={handleAddQuestion}
                    className="text-black bg-[#f6c68a] hover:bg-[#f9be77] focus:ring-2 focus:ring-[#794200] font-medium rounded-lg text-sm px-4 py-2"
                  >
                    新增
                  </button>
                )}
                <button
                  onClick={handleAddQuestion}
                  className="text- bg-[#f6f48a] hover:bg-[#e6e181] focus:ring-2 focus:ring-[#debd47] font-medium rounded-lg text-sm px-4 py-2"
                >
                  上傳
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-center text-gray-500">
                <thead className="text-base text-gray-700 bg-gray-50">
                  <tr>
                    <th scope="col" className="px-2 py-4">
                      問題
                    </th>
                    <th scope="col" className="px-2 py-4">
                      回答
                    </th>
                    <th scope="col" className="px-2 py-4">
                      功能
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question) => (
                    <tr
                      key={question.id}
                      className="border-b hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-2 py-3 font-medium text-left text-gray-900 whitespace-nowrap">
                        {question.question}
                      </td>
                      <td className="px-2 text-left py-3">{question.answer}</td>
                      <td className="px-3 py-3 flex space-x-2">
                        <FaEdit
                          onClick={() => handleEditQuestion(question.id)}
                          className="text-center w-5 hover:text-blue-800 cursor-pointer"
                        />
                        <FaTrashAlt
                          onClick={() => handleDeleteQuestion(question.id)}
                          className="text-center w-5 hover:text-red-800 cursor-pointer"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
